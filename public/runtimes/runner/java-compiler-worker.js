// Campus Pod Local practice: compiles Main.java in the browser with OpenJDK javac + TeaVM
// (teavm-javac, WasmGC). Kept warm between runs by the sandboxed runner.
// Messages: {type:"init", base} -> {type:"ready"} | {type:"load_failed", message}
//           {type:"compile", code, inputs[]} -> {type:"compiled", wasm} | {type:"compile_error", diagnostics}
//                                             | {type:"failed", message}
//
// Compatibility layer. The pinned TeaVM class library has no System.setIn / System.exit /
// java.util.Scanner, and its charset code (String<->bytes, InputStreamReader,
// OutputStreamWriter, PrintWriter(OutputStream)) doesn't build for WebAssembly GC. So:
//   - System.in in Main.java is rewritten to CampusPodIO.IN (outside strings and comments,
//     line/column positions unchanged), which the launcher fills with the run's input;
//   - when Main uses them, small UTF-8 versions of Scanner, InputStreamReader,
//     OutputStreamWriter and PrintWriter are compiled into Main's package. A class in the same
//     package takes precedence over `import java.util.*` / `import java.io.*`; exact imports
//     and java.io./java.util. qualified names of those four are rewritten to the local class.
let compiler = null;
let diagnostics = [];

const LAUNCHER = "CampusPodLauncher";
const SHIMMED = { Scanner: "util", InputStreamReader: "io", OutputStreamWriter: "io", PrintWriter: "io" };

/** Java string literal that is pure ASCII and immune to javac's early \u processing. */
function javaLiteral(s) {
  let r = '"';
  for (const ch of s) {
    const c = ch.codePointAt(0);
    if (ch === "\\") r += "\\\\";
    else if (ch === '"') r += '\\"';
    else if (ch === "\n") r += "\\n";
    else if (ch === "\r") r += "\\r";
    else if (ch === "\t") r += "\\t";
    else if (c < 0x20 || c === 0x7f) r += "\\" + c.toString(8).padStart(3, "0");
    else if (c > 0x7e) {
      for (const unit of String.fromCodePoint(c).split("")) r += "\\u" + unit.charCodeAt(0).toString(16).padStart(4, "0");
    } else r += ch;
  }
  return r + '"';
}

/** Each input is split into short literals so no constant exceeds the class-file limit. */
function launcherSource(inputs) {
  const cases = inputs.map((input) => {
    const parts = [];
    for (let i = 0; i < input.length; i += 4000) parts.push(javaLiteral(input.slice(i, i + 4000)));
    if (!parts.length) parts.push('""');
    return `new StringBuilder()${parts.map((p) => `.append(${p})`).join("")}.toString()`;
  });
  return `public class ${LAUNCHER} {
    private static String input(int i) {
        switch (i) {
${cases.map((c, i) => `            case ${i}: return ${c};`).join("\n")}
            default: return "";
        }
    }
    public static void main(String[] args) throws Throwable {
        CampusPodIO.IN = new java.io.ByteArrayInputStream(CampusPodIO.utf8(input(Integer.parseInt(args[0]))));
        try {
            Main.main(new String[0]);
        } catch (Throwable t) {
            System.out.flush();
            System.err.println("Exception in thread \\"main\\" " + t);
            throw t;
        }
        System.out.flush();
        System.err.flush();
    }
}
`;
}

const IO_SOURCE = String.raw`import java.io.IOException;
import java.io.InputStream;

public class CampusPodIO {
    public static InputStream IN = new java.io.ByteArrayInputStream(new byte[0]);

    /** UTF-8 encode without the charset classes. */
    public static byte[] utf8(String s) {
        java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
        for (int i = 0; i < s.length(); i++) {
            int c = s.charAt(i);
            if (Character.isHighSurrogate((char) c) && i + 1 < s.length() && Character.isLowSurrogate(s.charAt(i + 1))) {
                c = Character.toCodePoint((char) c, s.charAt(++i));
            }
            if (c < 0x80) out.write(c);
            else if (c < 0x800) { out.write(0xC0 | (c >> 6)); out.write(0x80 | (c & 0x3F)); }
            else if (c < 0x10000) { out.write(0xE0 | (c >> 12)); out.write(0x80 | ((c >> 6) & 0x3F)); out.write(0x80 | (c & 0x3F)); }
            else { out.write(0xF0 | (c >> 18)); out.write(0x80 | ((c >> 12) & 0x3F)); out.write(0x80 | ((c >> 6) & 0x3F)); out.write(0x80 | (c & 0x3F)); }
        }
        return out.toByteArray();
    }
}

/** UTF-8 decoding Reader without the charset classes. */
class CampusPodUtf8Reader extends java.io.Reader {
    private final InputStream in;
    private int pending = -1;

    CampusPodUtf8Reader(InputStream in) { this.in = in; }

    private int cont() throws IOException {
        int b = in.read();
        return b < 0 ? 0 : (b & 0x3F);
    }

    public int read(char[] buf, int off, int len) throws IOException {
        if (len == 0) return 0;
        int n = 0;
        while (n < len) {
            if (pending >= 0) { buf[off + n++] = (char) pending; pending = -1; continue; }
            if (n > 0 && in.available() <= 0) break;
            int c = in.read();
            if (c < 0) break;
            int cp;
            if (c < 0x80) cp = c;
            else if (c >= 0xF0) cp = ((c & 0x07) << 18) | (cont() << 12) | (cont() << 6) | cont();
            else if (c >= 0xE0) cp = ((c & 0x0F) << 12) | (cont() << 6) | cont();
            else if (c >= 0xC0) cp = ((c & 0x1F) << 6) | cont();
            else cp = 0xFFFD;
            if (cp >= 0x10000) {
                cp -= 0x10000;
                buf[off + n++] = (char) (0xD800 + (cp >> 10));
                pending = 0xDC00 + (cp & 0x3FF);
            } else buf[off + n++] = (char) cp;
        }
        return n == 0 ? -1 : n;
    }

    public boolean ready() throws IOException { return pending >= 0 || in.available() > 0; }
    public void close() {}

    static String readAll(InputStream in) {
        StringBuilder sb = new StringBuilder();
        char[] buf = new char[8192];
        try {
            CampusPodUtf8Reader r = new CampusPodUtf8Reader(in);
            int n;
            while ((n = r.read(buf, 0, buf.length)) > 0) sb.append(buf, 0, n);
        } catch (IOException e) {
            // ByteArrayInputStream doesn't throw
        }
        return sb.toString();
    }
}
`;

const SHIM_SOURCES = {
  InputStreamReader: String.raw`/** Campus Pod Local practice: UTF-8 InputStreamReader. */
public class InputStreamReader extends CampusPodUtf8Reader {
    public InputStreamReader(java.io.InputStream in) { super(in); }
    public InputStreamReader(java.io.InputStream in, String charsetName) { super(in); }
    public InputStreamReader(java.io.InputStream in, java.nio.charset.Charset cs) { super(in); }
}
`,
  OutputStreamWriter: String.raw`/** Campus Pod Local practice: UTF-8 OutputStreamWriter. */
public class OutputStreamWriter extends java.io.Writer {
    private final java.io.OutputStream out;
    public OutputStreamWriter(java.io.OutputStream out) { this.out = out; }
    public OutputStreamWriter(java.io.OutputStream out, String charsetName) { this.out = out; }
    public OutputStreamWriter(java.io.OutputStream out, java.nio.charset.Charset cs) { this.out = out; }
    public void write(char[] c, int off, int len) throws java.io.IOException {
        if (out instanceof java.io.PrintStream) {
            ((java.io.PrintStream) out).print(new String(c, off, len));
            return;
        }
        out.write(CampusPodIO.utf8(new String(c, off, len)));
    }
    public void flush() throws java.io.IOException { out.flush(); }
    public void close() throws java.io.IOException { flush(); }
}
`,
  PrintWriter: String.raw`/** Campus Pod Local practice: PrintWriter over System.out without the charset classes. */
public class PrintWriter extends java.io.PrintWriter {
    public PrintWriter(java.io.OutputStream out) { super(new CampusPodOut(out)); }
    public PrintWriter(java.io.OutputStream out, boolean autoFlush) { super(new CampusPodOut(out), autoFlush); }
    public PrintWriter(java.io.Writer out) { super(out); }
    public PrintWriter(java.io.Writer out, boolean autoFlush) { super(out, autoFlush); }
}

class CampusPodOut extends java.io.Writer {
    private final java.io.OutputStream out;
    CampusPodOut(java.io.OutputStream out) { this.out = out; }
    public void write(char[] c, int off, int len) throws java.io.IOException {
        if (out instanceof java.io.PrintStream) ((java.io.PrintStream) out).print(new String(c, off, len));
        else out.write(CampusPodIO.utf8(new String(c, off, len)));
    }
    public void flush() throws java.io.IOException { out.flush(); }
    public void close() throws java.io.IOException { flush(); }
}
`,
  Scanner: String.raw`import java.io.Closeable;
import java.io.InputStream;
import java.math.BigDecimal;
import java.math.BigInteger;
import java.util.NoSuchElementException;

/** Campus Pod Local practice: java.util.Scanner subset (whitespace-delimited tokens and lines). */
public class Scanner implements Closeable {
    private final String s;
    private int pos;

    public Scanner(InputStream in) { this.s = CampusPodUtf8Reader.readAll(in); }
    public Scanner(String text) { this.s = text == null ? "" : text; }

    private int tokenStart() {
        int p = pos;
        while (p < s.length() && Character.isWhitespace(s.charAt(p))) p++;
        return p;
    }
    private int tokenEnd(int start) {
        int p = start;
        while (p < s.length() && !Character.isWhitespace(s.charAt(p))) p++;
        return p;
    }
    private String peek() {
        int a = tokenStart();
        return a < s.length() ? s.substring(a, tokenEnd(a)) : null;
    }
    private static RuntimeException mismatch(String t) {
        return new NoSuchElementException("InputMismatchException: For input string: \"" + t + "\"");
    }

    public boolean hasNext() { return peek() != null; }
    public String next() {
        int a = tokenStart();
        if (a >= s.length()) throw new NoSuchElementException();
        int b = tokenEnd(a);
        pos = b;
        return s.substring(a, b);
    }
    public boolean hasNextInt() { String t = peek(); if (t == null) return false; try { Integer.parseInt(t); return true; } catch (NumberFormatException e) { return false; } }
    public boolean hasNextLong() { String t = peek(); if (t == null) return false; try { Long.parseLong(t); return true; } catch (NumberFormatException e) { return false; } }
    public boolean hasNextDouble() { String t = peek(); if (t == null) return false; try { Double.parseDouble(t); return true; } catch (NumberFormatException e) { return false; } }
    public int nextInt() { String t = next(); try { return Integer.parseInt(t); } catch (NumberFormatException e) { throw mismatch(t); } }
    public long nextLong() { String t = next(); try { return Long.parseLong(t); } catch (NumberFormatException e) { throw mismatch(t); } }
    public short nextShort() { String t = next(); try { return Short.parseShort(t); } catch (NumberFormatException e) { throw mismatch(t); } }
    public byte nextByte() { String t = next(); try { return Byte.parseByte(t); } catch (NumberFormatException e) { throw mismatch(t); } }
    public double nextDouble() { String t = next(); try { return Double.parseDouble(t); } catch (NumberFormatException e) { throw mismatch(t); } }
    public float nextFloat() { String t = next(); try { return Float.parseFloat(t); } catch (NumberFormatException e) { throw mismatch(t); } }
    public BigInteger nextBigInteger() { String t = next(); try { return new BigInteger(t); } catch (NumberFormatException e) { throw mismatch(t); } }
    public BigDecimal nextBigDecimal() { String t = next(); try { return new BigDecimal(t); } catch (NumberFormatException e) { throw mismatch(t); } }
    public boolean nextBoolean() {
        String t = next();
        if (t.equalsIgnoreCase("true")) return true;
        if (t.equalsIgnoreCase("false")) return false;
        throw mismatch(t);
    }
    public boolean hasNextLine() { return pos < s.length(); }
    public String nextLine() {
        if (pos >= s.length()) throw new NoSuchElementException("No line found");
        int nl = s.indexOf('\n', pos);
        String line;
        if (nl < 0) { line = s.substring(pos); pos = s.length(); }
        else { line = s.substring(pos, nl); pos = nl + 1; }
        if (line.endsWith("\r")) line = line.substring(0, line.length() - 1);
        return line;
    }
    public void close() {}
}
`,
};

/** Split Java source into code and non-code (string/char literals, text blocks, comments). */
function segments(src) {
  const out = [];
  let i = 0;
  let start = 0;
  const flush = (end, code) => {
    if (end > start) out.push({ code, text: src.slice(start, end) });
    start = end;
  };
  while (i < src.length) {
    const c = src[i];
    const n = src[i + 1];
    let end = -1;
    if (c === "/" && n === "/") {
      end = src.indexOf("\n", i);
      if (end < 0) end = src.length;
    } else if (c === "/" && n === "*") {
      end = src.indexOf("*/", i + 2);
      end = end < 0 ? src.length : end + 2;
    } else if (c === '"' && src.startsWith('"""', i)) {
      end = src.indexOf('"""', i + 3);
      end = end < 0 ? src.length : end + 3;
    } else if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < src.length && src[j] !== c && src[j] !== "\n") j += src[j] === "\\" ? 2 : 1;
      end = Math.min(j + 1, src.length);
    }
    if (end >= 0) {
      flush(i, true);
      flush(end, false);
      i = end;
    } else i += 1;
  }
  flush(src.length, true);
  return out;
}

/** Rewrites only code segments; javac's line numbers still point at the student's lines. */
function rewriteSource(src) {
  const blank = (m) => m.replace(/[^\n]/g, " ");
  const declared = (name) => new RegExp(`\\b(class|interface|record|enum)\\s+${name}\\b`).test(src);
  const shims = new Set();
  const code = segments(src)
    .map((seg) => {
      if (!seg.code) return seg.text;
      let t = seg.text.replace(/(?<![\w.$])(?:java\s*\.\s*lang\s*\.\s*)?System\s*\.\s*in(?![\w$])/g, (m) => "CampusPodIO.IN" + m.replace(/[^\n]/g, ""));
      for (const [name, pkg] of Object.entries(SHIMMED)) {
        if (declared(name)) continue;
        t = t
          .replace(new RegExp(`\\bimport\\s+java\\s*\\.\\s*${pkg}\\s*\\.\\s*${name}\\s*;`, "g"), blank)
          .replace(new RegExp(`\\bjava\\s*\\.\\s*${pkg}\\s*\\.\\s*${name}\\b`, "g"), name);
        if (new RegExp(`\\b${name}\\b`).test(t)) shims.add(name);
      }
      return t;
    })
    .join("");
  return { code, shims: [...shims] };
}

async function bytes(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  return new Int8Array(await res.arrayBuffer());
}

self.onmessage = async (e) => {
  const msg = e.data || {};
  if (msg.type === "init") {
    try {
      const { load } = await import(`${msg.base}compiler.wasm-runtime.js`);
      const [teavm, sdk, classlib] = await Promise.all([
        load(`${msg.base}compiler.wasm`),
        bytes(`${msg.base}compile-classlib-teavm.bin`),
        bytes(`${msg.base}runtime-classlib-teavm.bin`),
      ]);
      compiler = teavm.exports.createCompiler();
      compiler.setSdk(sdk);
      compiler.setTeaVMClasslib(classlib);
      // One listener for the compiler's lifetime (the registration has no destroy()).
      compiler.onDiagnostic((d) => {
        if (d.severity !== "error") return;
        diagnostics.push({ source: d.type, file: d.fileName || "", line: d.lineNumber || 0, column: d.columnNumber || 0, message: String(d.message || "") });
      });
      postMessage({ type: "ready" });
    } catch (err) {
      postMessage({ type: "load_failed", message: `The Java compiler couldn't start: ${err && err.message ? err.message : err}` });
    }
    return;
  }
  if (msg.type !== "compile" || !compiler) return;

  diagnostics = [];
  try {
    const { code, shims } = rewriteSource(msg.code);
    compiler.clearSourceFiles();
    compiler.clearOutputFiles();
    compiler.addSourceFile("Main.java", code);
    compiler.addSourceFile("CampusPodIO.java", IO_SOURCE);
    for (const name of shims) compiler.addSourceFile(`${name}.java`, SHIM_SOURCES[name]);
    compiler.addSourceFile(`${LAUNCHER}.java`, launcherSource(msg.inputs));
    if (!compiler.compile()) {
      postMessage({ type: "compile_error", diagnostics: explain(diagnostics) });
      return;
    }
    const ok = await compiler.generateWebAssembly({ outputName: "app", mainClass: LAUNCHER });
    if (!ok) {
      postMessage({ type: "compile_error", diagnostics: explain(diagnostics, true) });
      return;
    }
    const wasm = compiler.getWebAssemblyOutputFile("app.wasm");
    const copy = new Uint8Array(wasm.byteLength);
    copy.set(new Uint8Array(wasm.buffer, wasm.byteOffset, wasm.byteLength));
    postMessage({ type: "compiled", wasm: copy.buffer }, [copy.buffer]);
  } catch (err) {
    postMessage({ type: "failed", message: `The Java compiler failed: ${err && err.message ? err.message : err}` });
  }
};

/** The student's file is Main.java; diagnostics elsewhere come from our generated files. */
function explain(list, teavmStage = false) {
  const isMain = (d) => /(^|\/)Main\.java$/.test(d.file);
  const mine = list.filter(isMain);
  if (teavmStage) {
    const detail = (list[0]?.message || "").split("\n")[0];
    return [
      {
        line: mine[0]?.line || 0,
        column: 0,
        message: `Your code compiled, but it uses a Java API the in-browser runtime can't build (${detail}). Common causes: String.getBytes / new String(bytes), System.out.write, or printf/String.format with %n or decimals. The judge runs full Java.`,
      },
    ];
  }
  if (list.length && !mine.length) {
    const detail = list[0].message.split("\n")[0];
    return [{ line: 0, column: 0, message: `Main.java must declare \`public class Main\` with \`public static void main(String[] args)\` and no \`package\` line. (${detail})` }];
  }
  return mine.map(({ line, column, message }) => ({ line, column, message: unsupportedHint(message) }));
}

/** javac's "cannot find symbol" on a JDK member usually means the in-browser class library lacks it. */
function unsupportedHint(message) {
  const m = /cannot find symbol[\s\S]*?symbol:\s+(?:method|class|variable)\s+([\w$<>(),. ]+)[\s\S]*?location:\s+(?:class|interface|variable \w+ of type)\s+(java\.[\w.$]+)/.exec(message);
  if (!m) return message;
  return `${message}\n(${m[2]} in the in-browser runtime doesn't have ${m[1].trim()}. The judge runs full Java.)`;
}

// Messages that arrived before this module loaded (see spawn() in runner.js).
for (const e of self.__q || []) self.onmessage(e);
self.__q = null;
