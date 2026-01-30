var __defProp = Object.defineProperty;
var __typeError = (msg) => {
  throw TypeError(msg);
};
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
var __accessCheck = (obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg);
var __privateGet = (obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj));
var __privateAdd = (obj, member, value) => member.has(obj) ? __typeError("Cannot add the same private member more than once") : member instanceof WeakSet ? member.add(obj) : member.set(obj, value);
var __privateSet = (obj, member, value, setter) => (__accessCheck(obj, member, "write to private field"), setter ? setter.call(obj, value) : member.set(obj, value), value);
var __privateMethod = (obj, member, method) => (__accessCheck(obj, member, "access private method"), method);
var _a, __brand_DbNull, _b, __brand_JsonNull, _c2, __brand_AnyNull, _d2, _t2, _e2, _t3, _f, _t4, _e3, _r2, _n2, _l2, _i3, _s, _o2, _c3, _a3, _e7_instances, u_fn, p_fn, d_fn, m_fn, _g, _t5, _e4, _Ft_instances, r_fn, n_fn, l_fn, i_fn, s_fn, o_fn, _h, _t6, _e5, _r3, _n3, _i2, _Nr_instances, t_fn, _j, _t7, _e6, _r4, _n4, _l3, _i4, __r_instances, s_fn2, o_fn2, c_fn, a_fn, _k, _t8, _e7, _r5, _Kn_instances, n_fn2, l_fn2, _l4, _t9, _e8, _r6, _n5, _l5, _Dt_instances, i_fn2, s_fn3, o_fn3, c_fn2, a_fn2, u_fn2, p_fn2, d_fn2, m_fn2, _m;
import { ipcMain, app, BrowserWindow, Menu } from "electron";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import * as path$1 from "node:path";
import path__default from "node:path";
import require$$0 from "fs";
import require$$1 from "path";
import require$$2 from "os";
import require$$3 from "crypto";
import pg2 from "pg";
import require$$0$1 from "node:crypto";
import require$$3$1 from "node:fs";
import require$$4$1 from "node:async_hooks";
import require$$5 from "node:events";
import require$$6 from "node:os";
var commonjsGlobal = typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : typeof self !== "undefined" ? self : {};
var main = { exports: {} };
const version$1 = "17.2.3";
const require$$4 = {
  version: version$1
};
const fs = require$$0;
const path = require$$1;
const os$1 = require$$2;
const crypto$1 = require$$3;
const packageJson = require$$4;
const version = packageJson.version;
const TIPS = [
  "🔐 encrypt with Dotenvx: https://dotenvx.com",
  "🔐 prevent committing .env to code: https://dotenvx.com/precommit",
  "🔐 prevent building .env in docker: https://dotenvx.com/prebuild",
  "📡 add observability to secrets: https://dotenvx.com/ops",
  "👥 sync secrets across teammates & machines: https://dotenvx.com/ops",
  "🗂️ backup and recover secrets: https://dotenvx.com/ops",
  "✅ audit secrets and track compliance: https://dotenvx.com/ops",
  "🔄 add secrets lifecycle management: https://dotenvx.com/ops",
  "🔑 add access controls to secrets: https://dotenvx.com/ops",
  "🛠️  run anywhere with `dotenvx run -- yourcommand`",
  "⚙️  specify custom .env file path with { path: '/custom/path/.env' }",
  "⚙️  enable debug logging with { debug: true }",
  "⚙️  override existing env vars with { override: true }",
  "⚙️  suppress all logs with { quiet: true }",
  "⚙️  write to custom object with { processEnv: myObject }",
  "⚙️  load multiple .env files with { path: ['.env.local', '.env'] }"
];
function _getRandomTip() {
  return TIPS[Math.floor(Math.random() * TIPS.length)];
}
function parseBoolean(value) {
  if (typeof value === "string") {
    return !["false", "0", "no", "off", ""].includes(value.toLowerCase());
  }
  return Boolean(value);
}
function supportsAnsi() {
  return process.stdout.isTTY;
}
function dim$1(text) {
  return supportsAnsi() ? `\x1B[2m${text}\x1B[0m` : text;
}
const LINE = /(?:^|^)\s*(?:export\s+)?([\w.-]+)(?:\s*=\s*?|:\s+?)(\s*'(?:\\'|[^'])*'|\s*"(?:\\"|[^"])*"|\s*`(?:\\`|[^`])*`|[^#\r\n]+)?\s*(?:#.*)?(?:$|$)/mg;
function parse$1(src) {
  const obj = {};
  let lines = src.toString();
  lines = lines.replace(/\r\n?/mg, "\n");
  let match;
  while ((match = LINE.exec(lines)) != null) {
    const key = match[1];
    let value = match[2] || "";
    value = value.trim();
    const maybeQuote = value[0];
    value = value.replace(/^(['"`])([\s\S]*)\1$/mg, "$2");
    if (maybeQuote === '"') {
      value = value.replace(/\\n/g, "\n");
      value = value.replace(/\\r/g, "\r");
    }
    obj[key] = value;
  }
  return obj;
}
function _parseVault(options2) {
  options2 = options2 || {};
  const vaultPath = _vaultPath(options2);
  options2.path = vaultPath;
  const result = DotenvModule.configDotenv(options2);
  if (!result.parsed) {
    const err = new Error(`MISSING_DATA: Cannot parse ${vaultPath} for an unknown reason`);
    err.code = "MISSING_DATA";
    throw err;
  }
  const keys = _dotenvKey(options2).split(",");
  const length = keys.length;
  let decrypted;
  for (let i = 0; i < length; i++) {
    try {
      const key = keys[i].trim();
      const attrs = _instructions(result, key);
      decrypted = DotenvModule.decrypt(attrs.ciphertext, attrs.key);
      break;
    } catch (error) {
      if (i + 1 >= length) {
        throw error;
      }
    }
  }
  return DotenvModule.parse(decrypted);
}
function _warn(message) {
  console.error(`[dotenv@${version}][WARN] ${message}`);
}
function _debug(message) {
  console.log(`[dotenv@${version}][DEBUG] ${message}`);
}
function _log(message) {
  console.log(`[dotenv@${version}] ${message}`);
}
function _dotenvKey(options2) {
  if (options2 && options2.DOTENV_KEY && options2.DOTENV_KEY.length > 0) {
    return options2.DOTENV_KEY;
  }
  if (process.env.DOTENV_KEY && process.env.DOTENV_KEY.length > 0) {
    return process.env.DOTENV_KEY;
  }
  return "";
}
function _instructions(result, dotenvKey) {
  let uri;
  try {
    uri = new URL(dotenvKey);
  } catch (error) {
    if (error.code === "ERR_INVALID_URL") {
      const err = new Error("INVALID_DOTENV_KEY: Wrong format. Must be in valid uri format like dotenv://:key_1234@dotenvx.com/vault/.env.vault?environment=development");
      err.code = "INVALID_DOTENV_KEY";
      throw err;
    }
    throw error;
  }
  const key = uri.password;
  if (!key) {
    const err = new Error("INVALID_DOTENV_KEY: Missing key part");
    err.code = "INVALID_DOTENV_KEY";
    throw err;
  }
  const environment = uri.searchParams.get("environment");
  if (!environment) {
    const err = new Error("INVALID_DOTENV_KEY: Missing environment part");
    err.code = "INVALID_DOTENV_KEY";
    throw err;
  }
  const environmentKey = `DOTENV_VAULT_${environment.toUpperCase()}`;
  const ciphertext = result.parsed[environmentKey];
  if (!ciphertext) {
    const err = new Error(`NOT_FOUND_DOTENV_ENVIRONMENT: Cannot locate environment ${environmentKey} in your .env.vault file.`);
    err.code = "NOT_FOUND_DOTENV_ENVIRONMENT";
    throw err;
  }
  return { ciphertext, key };
}
function _vaultPath(options2) {
  let possibleVaultPath = null;
  if (options2 && options2.path && options2.path.length > 0) {
    if (Array.isArray(options2.path)) {
      for (const filepath of options2.path) {
        if (fs.existsSync(filepath)) {
          possibleVaultPath = filepath.endsWith(".vault") ? filepath : `${filepath}.vault`;
        }
      }
    } else {
      possibleVaultPath = options2.path.endsWith(".vault") ? options2.path : `${options2.path}.vault`;
    }
  } else {
    possibleVaultPath = path.resolve(process.cwd(), ".env.vault");
  }
  if (fs.existsSync(possibleVaultPath)) {
    return possibleVaultPath;
  }
  return null;
}
function _resolveHome(envPath) {
  return envPath[0] === "~" ? path.join(os$1.homedir(), envPath.slice(1)) : envPath;
}
function _configVault(options2) {
  const debug2 = parseBoolean(process.env.DOTENV_CONFIG_DEBUG || options2 && options2.debug);
  const quiet = parseBoolean(process.env.DOTENV_CONFIG_QUIET || options2 && options2.quiet);
  if (debug2 || !quiet) {
    _log("Loading env from encrypted .env.vault");
  }
  const parsed = DotenvModule._parseVault(options2);
  let processEnv2 = process.env;
  if (options2 && options2.processEnv != null) {
    processEnv2 = options2.processEnv;
  }
  DotenvModule.populate(processEnv2, parsed, options2);
  return { parsed };
}
function configDotenv(options2) {
  const dotenvPath = path.resolve(process.cwd(), ".env");
  let encoding = "utf8";
  let processEnv2 = process.env;
  if (options2 && options2.processEnv != null) {
    processEnv2 = options2.processEnv;
  }
  let debug2 = parseBoolean(processEnv2.DOTENV_CONFIG_DEBUG || options2 && options2.debug);
  let quiet = parseBoolean(processEnv2.DOTENV_CONFIG_QUIET || options2 && options2.quiet);
  if (options2 && options2.encoding) {
    encoding = options2.encoding;
  } else {
    if (debug2) {
      _debug("No encoding is specified. UTF-8 is used by default");
    }
  }
  let optionPaths = [dotenvPath];
  if (options2 && options2.path) {
    if (!Array.isArray(options2.path)) {
      optionPaths = [_resolveHome(options2.path)];
    } else {
      optionPaths = [];
      for (const filepath of options2.path) {
        optionPaths.push(_resolveHome(filepath));
      }
    }
  }
  let lastError;
  const parsedAll = {};
  for (const path2 of optionPaths) {
    try {
      const parsed = DotenvModule.parse(fs.readFileSync(path2, { encoding }));
      DotenvModule.populate(parsedAll, parsed, options2);
    } catch (e7) {
      if (debug2) {
        _debug(`Failed to load ${path2} ${e7.message}`);
      }
      lastError = e7;
    }
  }
  const populated = DotenvModule.populate(processEnv2, parsedAll, options2);
  debug2 = parseBoolean(processEnv2.DOTENV_CONFIG_DEBUG || debug2);
  quiet = parseBoolean(processEnv2.DOTENV_CONFIG_QUIET || quiet);
  if (debug2 || !quiet) {
    const keysCount = Object.keys(populated).length;
    const shortPaths = [];
    for (const filePath of optionPaths) {
      try {
        const relative = path.relative(process.cwd(), filePath);
        shortPaths.push(relative);
      } catch (e7) {
        if (debug2) {
          _debug(`Failed to load ${filePath} ${e7.message}`);
        }
        lastError = e7;
      }
    }
    _log(`injecting env (${keysCount}) from ${shortPaths.join(",")} ${dim$1(`-- tip: ${_getRandomTip()}`)}`);
  }
  if (lastError) {
    return { parsed: parsedAll, error: lastError };
  } else {
    return { parsed: parsedAll };
  }
}
function config$2(options2) {
  if (_dotenvKey(options2).length === 0) {
    return DotenvModule.configDotenv(options2);
  }
  const vaultPath = _vaultPath(options2);
  if (!vaultPath) {
    _warn(`You set DOTENV_KEY but you are missing a .env.vault file at ${vaultPath}. Did you forget to build it?`);
    return DotenvModule.configDotenv(options2);
  }
  return DotenvModule._configVault(options2);
}
function decrypt(encrypted, keyStr) {
  const key = Buffer.from(keyStr.slice(-64), "hex");
  let ciphertext = Buffer.from(encrypted, "base64");
  const nonce = ciphertext.subarray(0, 12);
  const authTag = ciphertext.subarray(-16);
  ciphertext = ciphertext.subarray(12, -16);
  try {
    const aesgcm = crypto$1.createDecipheriv("aes-256-gcm", key, nonce);
    aesgcm.setAuthTag(authTag);
    return `${aesgcm.update(ciphertext)}${aesgcm.final()}`;
  } catch (error) {
    const isRange = error instanceof RangeError;
    const invalidKeyLength = error.message === "Invalid key length";
    const decryptionFailed = error.message === "Unsupported state or unable to authenticate data";
    if (isRange || invalidKeyLength) {
      const err = new Error("INVALID_DOTENV_KEY: It must be 64 characters long (or more)");
      err.code = "INVALID_DOTENV_KEY";
      throw err;
    } else if (decryptionFailed) {
      const err = new Error("DECRYPTION_FAILED: Please check your DOTENV_KEY");
      err.code = "DECRYPTION_FAILED";
      throw err;
    } else {
      throw error;
    }
  }
}
function populate(processEnv2, parsed, options2 = {}) {
  const debug2 = Boolean(options2 && options2.debug);
  const override = Boolean(options2 && options2.override);
  const populated = {};
  if (typeof parsed !== "object") {
    const err = new Error("OBJECT_REQUIRED: Please check the processEnv argument being passed to populate");
    err.code = "OBJECT_REQUIRED";
    throw err;
  }
  for (const key of Object.keys(parsed)) {
    if (Object.prototype.hasOwnProperty.call(processEnv2, key)) {
      if (override === true) {
        processEnv2[key] = parsed[key];
        populated[key] = parsed[key];
      }
      if (debug2) {
        if (override === true) {
          _debug(`"${key}" is already defined and WAS overwritten`);
        } else {
          _debug(`"${key}" is already defined and was NOT overwritten`);
        }
      }
    } else {
      processEnv2[key] = parsed[key];
      populated[key] = parsed[key];
    }
  }
  return populated;
}
const DotenvModule = {
  configDotenv,
  _configVault,
  _parseVault,
  config: config$2,
  decrypt,
  parse: parse$1,
  populate
};
main.exports.configDotenv = DotenvModule.configDotenv;
main.exports._configVault = DotenvModule._configVault;
main.exports._parseVault = DotenvModule._parseVault;
main.exports.config = DotenvModule.config;
main.exports.decrypt = DotenvModule.decrypt;
main.exports.parse = DotenvModule.parse;
main.exports.populate = DotenvModule.populate;
main.exports = DotenvModule;
var mainExports = main.exports;
const options = {};
if (process.env.DOTENV_CONFIG_ENCODING != null) {
  options.encoding = process.env.DOTENV_CONFIG_ENCODING;
}
if (process.env.DOTENV_CONFIG_PATH != null) {
  options.path = process.env.DOTENV_CONFIG_PATH;
}
if (process.env.DOTENV_CONFIG_QUIET != null) {
  options.quiet = process.env.DOTENV_CONFIG_QUIET;
}
if (process.env.DOTENV_CONFIG_DEBUG != null) {
  options.debug = process.env.DOTENV_CONFIG_DEBUG;
}
if (process.env.DOTENV_CONFIG_OVERRIDE != null) {
  options.override = process.env.DOTENV_CONFIG_OVERRIDE;
}
if (process.env.DOTENV_CONFIG_DOTENV_KEY != null) {
  options.DOTENV_KEY = process.env.DOTENV_CONFIG_DOTENV_KEY;
}
var envOptions = options;
const re = /^dotenv_config_(encoding|path|quiet|debug|override|DOTENV_KEY)=(.+)$/;
var cliOptions = function optionMatcher(args) {
  const options2 = args.reduce(function(acc, cur) {
    const matches = cur.match(re);
    if (matches) {
      acc[matches[1]] = matches[2];
    }
    return acc;
  }, {});
  if (!("quiet" in options2)) {
    options2.quiet = "true";
  }
  return options2;
};
(function() {
  mainExports.config(
    Object.assign(
      {},
      envOptions,
      cliOptions(process.argv)
    )
  );
})();
var __defProp$1 = Object.defineProperty;
var __export$1 = (target, all) => {
  for (var name2 in all)
    __defProp$1(target, name2, { get: all[name2], enumerable: true });
};
var colors_exports = {};
__export$1(colors_exports, {
  $: () => $$1,
  bgBlack: () => bgBlack,
  bgBlue: () => bgBlue,
  bgCyan: () => bgCyan,
  bgGreen: () => bgGreen,
  bgMagenta: () => bgMagenta,
  bgRed: () => bgRed,
  bgWhite: () => bgWhite,
  bgYellow: () => bgYellow,
  black: () => black,
  blue: () => blue,
  bold: () => bold,
  cyan: () => cyan,
  dim: () => dim,
  gray: () => gray,
  green: () => green,
  grey: () => grey,
  hidden: () => hidden,
  inverse: () => inverse,
  italic: () => italic,
  magenta: () => magenta,
  red: () => red,
  reset: () => reset,
  strikethrough: () => strikethrough,
  underline: () => underline,
  white: () => white,
  yellow: () => yellow
});
var FORCE_COLOR;
var NODE_DISABLE_COLORS;
var NO_COLOR;
var TERM;
var isTTY = true;
if (typeof process !== "undefined") {
  ({ FORCE_COLOR, NODE_DISABLE_COLORS, NO_COLOR, TERM } = process.env || {});
  isTTY = process.stdout && process.stdout.isTTY;
}
var $$1 = {
  enabled: !NODE_DISABLE_COLORS && NO_COLOR == null && TERM !== "dumb" && (FORCE_COLOR != null && FORCE_COLOR !== "0" || isTTY)
};
function init(x, y) {
  let rgx = new RegExp(`\\x1b\\[${y}m`, "g");
  let open = `\x1B[${x}m`, close = `\x1B[${y}m`;
  return function(txt) {
    if (!$$1.enabled || txt == null) return txt;
    return open + (!!~("" + txt).indexOf(close) ? txt.replace(rgx, close + open) : txt) + close;
  };
}
var reset = init(0, 0);
var bold = init(1, 22);
var dim = init(2, 22);
var italic = init(3, 23);
var underline = init(4, 24);
var inverse = init(7, 27);
var hidden = init(8, 28);
var strikethrough = init(9, 29);
var black = init(30, 39);
var red = init(31, 39);
var green = init(32, 39);
var yellow = init(33, 39);
var blue = init(34, 39);
var magenta = init(35, 39);
var cyan = init(36, 39);
var white = init(37, 39);
var gray = init(90, 39);
var grey = init(90, 39);
var bgBlack = init(40, 49);
var bgRed = init(41, 49);
var bgGreen = init(42, 49);
var bgYellow = init(43, 49);
var bgBlue = init(44, 49);
var bgMagenta = init(45, 49);
var bgCyan = init(46, 49);
var bgWhite = init(47, 49);
var MAX_ARGS_HISTORY = 100;
var COLORS = ["green", "yellow", "blue", "magenta", "cyan", "red"];
var argsHistory = [];
var lastTimestamp = Date.now();
var lastColor = 0;
var processEnv = typeof process !== "undefined" ? process.env : {};
globalThis.DEBUG ?? (globalThis.DEBUG = processEnv.DEBUG ?? "");
globalThis.DEBUG_COLORS ?? (globalThis.DEBUG_COLORS = processEnv.DEBUG_COLORS ? processEnv.DEBUG_COLORS === "true" : true);
var topProps = {
  enable(namespace) {
    if (typeof namespace === "string") {
      globalThis.DEBUG = namespace;
    }
  },
  disable() {
    const prev = globalThis.DEBUG;
    globalThis.DEBUG = "";
    return prev;
  },
  // this is the core logic to check if logging should happen or not
  enabled(namespace) {
    const listenedNamespaces = globalThis.DEBUG.split(",").map((s) => {
      return s.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
    });
    const isListened = listenedNamespaces.some((listenedNamespace) => {
      if (listenedNamespace === "" || listenedNamespace[0] === "-") return false;
      return namespace.match(RegExp(listenedNamespace.split("*").join(".*") + "$"));
    });
    const isExcluded = listenedNamespaces.some((listenedNamespace) => {
      if (listenedNamespace === "" || listenedNamespace[0] !== "-") return false;
      return namespace.match(RegExp(listenedNamespace.slice(1).split("*").join(".*") + "$"));
    });
    return isListened && !isExcluded;
  },
  log: (...args) => {
    const [namespace, format, ...rest] = args;
    const logWithFormatting = console.warn ?? console.log;
    logWithFormatting(`${namespace} ${format}`, ...rest);
  },
  formatters: {}
  // not implemented
};
function debugCreate(namespace) {
  const instanceProps = {
    color: COLORS[lastColor++ % COLORS.length],
    enabled: topProps.enabled(namespace),
    namespace,
    log: topProps.log,
    extend: () => {
    }
    // not implemented
  };
  const debugCall = (...args) => {
    const { enabled, namespace: namespace2, color, log: log3 } = instanceProps;
    if (args.length !== 0) {
      argsHistory.push([namespace2, ...args]);
    }
    if (argsHistory.length > MAX_ARGS_HISTORY) {
      argsHistory.shift();
    }
    if (topProps.enabled(namespace2) || enabled) {
      const stringArgs = args.map((arg) => {
        if (typeof arg === "string") {
          return arg;
        }
        return safeStringify(arg);
      });
      const ms = `+${Date.now() - lastTimestamp}ms`;
      lastTimestamp = Date.now();
      if (globalThis.DEBUG_COLORS) {
        log3(colors_exports[color](bold(namespace2)), ...stringArgs, colors_exports[color](ms));
      } else {
        log3(namespace2, ...stringArgs, ms);
      }
    }
  };
  return new Proxy(debugCall, {
    get: (_, prop) => instanceProps[prop],
    set: (_, prop, value) => instanceProps[prop] = value
  });
}
var Debug = new Proxy(debugCreate, {
  get: (_, prop) => topProps[prop],
  set: (_, prop, value) => topProps[prop] = value
});
function safeStringify(value, indent = 2) {
  const cache = /* @__PURE__ */ new Set();
  return JSON.stringify(
    value,
    (key, value2) => {
      if (typeof value2 === "object" && value2 !== null) {
        if (cache.has(value2)) {
          return `[Circular *]`;
        }
        cache.add(value2);
      } else if (typeof value2 === "bigint") {
        return value2.toString();
      }
      return value2;
    },
    indent
  );
}
var DriverAdapterError = class extends Error {
  constructor(payload) {
    super(typeof payload["message"] === "string" ? payload["message"] : payload.kind);
    __publicField(this, "name", "DriverAdapterError");
    __publicField(this, "cause");
    this.cause = payload;
  }
};
Debug("driver-adapter-utils");
var ColumnTypeEnum = {
  // Scalars
  Int32: 0,
  Int64: 1,
  Float: 2,
  Double: 3,
  Numeric: 4,
  Boolean: 5,
  Text: 7,
  Date: 8,
  Time: 9,
  DateTime: 10,
  Json: 11,
  Bytes: 13,
  Uuid: 15,
  // Arrays
  Int32Array: 64,
  Int64Array: 65,
  FloatArray: 66,
  DoubleArray: 67,
  NumericArray: 68,
  BooleanArray: 69,
  CharacterArray: 70,
  TextArray: 71,
  DateArray: 72,
  TimeArray: 73,
  DateTimeArray: 74,
  JsonArray: 75,
  BytesArray: 77,
  UuidArray: 78
};
const BACKSLASH = "\\";
const DQUOT = '"';
const LBRACE = "{";
const RBRACE = "}";
const LBRACKET = "[";
const EQUALS = "=";
const COMMA = ",";
const NULL_STRING = "NULL";
function makeParseArrayWithTransform(transform) {
  const haveTransform = transform != null;
  return function parseArray2(str) {
    const rbraceIndex = str.length - 1;
    if (rbraceIndex === 1) {
      return [];
    }
    if (str[rbraceIndex] !== RBRACE) {
      throw new Error("Invalid array text - must end with }");
    }
    let position = 0;
    if (str[position] === LBRACKET) {
      position = str.indexOf(EQUALS) + 1;
    }
    if (str[position++] !== LBRACE) {
      throw new Error("Invalid array text - must start with {");
    }
    const output = [];
    let current = output;
    const stack = [];
    let currentStringStart = position;
    let currentString = "";
    let expectValue = true;
    for (; position < rbraceIndex; ++position) {
      let char = str[position];
      if (char === DQUOT) {
        currentStringStart = ++position;
        let dquot = str.indexOf(DQUOT, currentStringStart);
        let backSlash = str.indexOf(BACKSLASH, currentStringStart);
        while (backSlash !== -1 && backSlash < dquot) {
          position = backSlash;
          const part2 = str.slice(currentStringStart, position);
          currentString += part2;
          currentStringStart = ++position;
          if (dquot === position++) {
            dquot = str.indexOf(DQUOT, position);
          }
          backSlash = str.indexOf(BACKSLASH, position);
        }
        position = dquot;
        const part = str.slice(currentStringStart, position);
        currentString += part;
        current.push(haveTransform ? transform(currentString) : currentString);
        currentString = "";
        expectValue = false;
      } else if (char === LBRACE) {
        const newArray = [];
        current.push(newArray);
        stack.push(current);
        current = newArray;
        currentStringStart = position + 1;
        expectValue = true;
      } else if (char === COMMA) {
        expectValue = true;
      } else if (char === RBRACE) {
        expectValue = false;
        const arr = stack.pop();
        if (arr === void 0) {
          throw new Error("Invalid array text - too many '}'");
        }
        current = arr;
      } else if (expectValue) {
        currentStringStart = position;
        while ((char = str[position]) !== COMMA && char !== RBRACE && position < rbraceIndex) {
          ++position;
        }
        const part = str.slice(currentStringStart, position--);
        current.push(
          part === NULL_STRING ? null : haveTransform ? transform(part) : part
        );
        expectValue = false;
      } else {
        throw new Error("Was expecting delimeter");
      }
    }
    return output;
  };
}
const parseArray = makeParseArrayWithTransform();
var parse = (source, transform) => transform != null ? makeParseArrayWithTransform(transform)(source) : parseArray(source);
var name = "@prisma/adapter-pg";
var FIRST_NORMAL_OBJECT_ID = 16384;
var { types } = pg2;
var { builtins: ScalarColumnType, getTypeParser } = types;
var AdditionalScalarColumnType = {
  NAME: 19
};
var ArrayColumnType = {
  BIT_ARRAY: 1561,
  BOOL_ARRAY: 1e3,
  BYTEA_ARRAY: 1001,
  BPCHAR_ARRAY: 1014,
  CHAR_ARRAY: 1002,
  CIDR_ARRAY: 651,
  DATE_ARRAY: 1182,
  FLOAT4_ARRAY: 1021,
  FLOAT8_ARRAY: 1022,
  INET_ARRAY: 1041,
  INT2_ARRAY: 1005,
  INT4_ARRAY: 1007,
  INT8_ARRAY: 1016,
  JSONB_ARRAY: 3807,
  JSON_ARRAY: 199,
  MONEY_ARRAY: 791,
  NUMERIC_ARRAY: 1231,
  OID_ARRAY: 1028,
  TEXT_ARRAY: 1009,
  TIMESTAMP_ARRAY: 1115,
  TIMESTAMPTZ_ARRAY: 1185,
  TIME_ARRAY: 1183,
  UUID_ARRAY: 2951,
  VARBIT_ARRAY: 1563,
  VARCHAR_ARRAY: 1015,
  XML_ARRAY: 143
};
var UnsupportedNativeDataType = (_a = class extends Error {
  constructor(code) {
    super();
    __publicField(this, "type");
    this.type = _a.typeNames[code] || "Unknown";
    this.message = `Unsupported column type ${this.type}`;
  }
}, // map of type codes to type names
__publicField(_a, "typeNames", {
  16: "bool",
  17: "bytea",
  18: "char",
  19: "name",
  20: "int8",
  21: "int2",
  22: "int2vector",
  23: "int4",
  24: "regproc",
  25: "text",
  26: "oid",
  27: "tid",
  28: "xid",
  29: "cid",
  30: "oidvector",
  32: "pg_ddl_command",
  71: "pg_type",
  75: "pg_attribute",
  81: "pg_proc",
  83: "pg_class",
  114: "json",
  142: "xml",
  194: "pg_node_tree",
  269: "table_am_handler",
  325: "index_am_handler",
  600: "point",
  601: "lseg",
  602: "path",
  603: "box",
  604: "polygon",
  628: "line",
  650: "cidr",
  700: "float4",
  701: "float8",
  705: "unknown",
  718: "circle",
  774: "macaddr8",
  790: "money",
  829: "macaddr",
  869: "inet",
  1033: "aclitem",
  1042: "bpchar",
  1043: "varchar",
  1082: "date",
  1083: "time",
  1114: "timestamp",
  1184: "timestamptz",
  1186: "interval",
  1266: "timetz",
  1560: "bit",
  1562: "varbit",
  1700: "numeric",
  1790: "refcursor",
  2202: "regprocedure",
  2203: "regoper",
  2204: "regoperator",
  2205: "regclass",
  2206: "regtype",
  2249: "record",
  2275: "cstring",
  2276: "any",
  2277: "anyarray",
  2278: "void",
  2279: "trigger",
  2280: "language_handler",
  2281: "internal",
  2283: "anyelement",
  2287: "_record",
  2776: "anynonarray",
  2950: "uuid",
  2970: "txid_snapshot",
  3115: "fdw_handler",
  3220: "pg_lsn",
  3310: "tsm_handler",
  3361: "pg_ndistinct",
  3402: "pg_dependencies",
  3500: "anyenum",
  3614: "tsvector",
  3615: "tsquery",
  3642: "gtsvector",
  3734: "regconfig",
  3769: "regdictionary",
  3802: "jsonb",
  3831: "anyrange",
  3838: "event_trigger",
  3904: "int4range",
  3906: "numrange",
  3908: "tsrange",
  3910: "tstzrange",
  3912: "daterange",
  3926: "int8range",
  4072: "jsonpath",
  4089: "regnamespace",
  4096: "regrole",
  4191: "regcollation",
  4451: "int4multirange",
  4532: "nummultirange",
  4533: "tsmultirange",
  4534: "tstzmultirange",
  4535: "datemultirange",
  4536: "int8multirange",
  4537: "anymultirange",
  4538: "anycompatiblemultirange",
  4600: "pg_brin_bloom_summary",
  4601: "pg_brin_minmax_multi_summary",
  5017: "pg_mcv_list",
  5038: "pg_snapshot",
  5069: "xid8",
  5077: "anycompatible",
  5078: "anycompatiblearray",
  5079: "anycompatiblenonarray",
  5080: "anycompatiblerange"
}), _a);
function fieldToColumnType(fieldTypeId) {
  switch (fieldTypeId) {
    case ScalarColumnType.INT2:
    case ScalarColumnType.INT4:
      return ColumnTypeEnum.Int32;
    case ScalarColumnType.INT8:
      return ColumnTypeEnum.Int64;
    case ScalarColumnType.FLOAT4:
      return ColumnTypeEnum.Float;
    case ScalarColumnType.FLOAT8:
      return ColumnTypeEnum.Double;
    case ScalarColumnType.BOOL:
      return ColumnTypeEnum.Boolean;
    case ScalarColumnType.DATE:
      return ColumnTypeEnum.Date;
    case ScalarColumnType.TIME:
    case ScalarColumnType.TIMETZ:
      return ColumnTypeEnum.Time;
    case ScalarColumnType.TIMESTAMP:
    case ScalarColumnType.TIMESTAMPTZ:
      return ColumnTypeEnum.DateTime;
    case ScalarColumnType.NUMERIC:
    case ScalarColumnType.MONEY:
      return ColumnTypeEnum.Numeric;
    case ScalarColumnType.JSON:
    case ScalarColumnType.JSONB:
      return ColumnTypeEnum.Json;
    case ScalarColumnType.UUID:
      return ColumnTypeEnum.Uuid;
    case ScalarColumnType.OID:
      return ColumnTypeEnum.Int64;
    case ScalarColumnType.BPCHAR:
    case ScalarColumnType.TEXT:
    case ScalarColumnType.VARCHAR:
    case ScalarColumnType.BIT:
    case ScalarColumnType.VARBIT:
    case ScalarColumnType.INET:
    case ScalarColumnType.CIDR:
    case ScalarColumnType.XML:
    case AdditionalScalarColumnType.NAME:
      return ColumnTypeEnum.Text;
    case ScalarColumnType.BYTEA:
      return ColumnTypeEnum.Bytes;
    case ArrayColumnType.INT2_ARRAY:
    case ArrayColumnType.INT4_ARRAY:
      return ColumnTypeEnum.Int32Array;
    case ArrayColumnType.FLOAT4_ARRAY:
      return ColumnTypeEnum.FloatArray;
    case ArrayColumnType.FLOAT8_ARRAY:
      return ColumnTypeEnum.DoubleArray;
    case ArrayColumnType.NUMERIC_ARRAY:
    case ArrayColumnType.MONEY_ARRAY:
      return ColumnTypeEnum.NumericArray;
    case ArrayColumnType.BOOL_ARRAY:
      return ColumnTypeEnum.BooleanArray;
    case ArrayColumnType.CHAR_ARRAY:
      return ColumnTypeEnum.CharacterArray;
    case ArrayColumnType.BPCHAR_ARRAY:
    case ArrayColumnType.TEXT_ARRAY:
    case ArrayColumnType.VARCHAR_ARRAY:
    case ArrayColumnType.VARBIT_ARRAY:
    case ArrayColumnType.BIT_ARRAY:
    case ArrayColumnType.INET_ARRAY:
    case ArrayColumnType.CIDR_ARRAY:
    case ArrayColumnType.XML_ARRAY:
      return ColumnTypeEnum.TextArray;
    case ArrayColumnType.DATE_ARRAY:
      return ColumnTypeEnum.DateArray;
    case ArrayColumnType.TIME_ARRAY:
      return ColumnTypeEnum.TimeArray;
    case ArrayColumnType.TIMESTAMP_ARRAY:
      return ColumnTypeEnum.DateTimeArray;
    case ArrayColumnType.TIMESTAMPTZ_ARRAY:
      return ColumnTypeEnum.DateTimeArray;
    case ArrayColumnType.JSON_ARRAY:
    case ArrayColumnType.JSONB_ARRAY:
      return ColumnTypeEnum.JsonArray;
    case ArrayColumnType.BYTEA_ARRAY:
      return ColumnTypeEnum.BytesArray;
    case ArrayColumnType.UUID_ARRAY:
      return ColumnTypeEnum.UuidArray;
    case ArrayColumnType.INT8_ARRAY:
    case ArrayColumnType.OID_ARRAY:
      return ColumnTypeEnum.Int64Array;
    default:
      if (fieldTypeId >= FIRST_NORMAL_OBJECT_ID) {
        return ColumnTypeEnum.Text;
      }
      throw new UnsupportedNativeDataType(fieldTypeId);
  }
}
function normalize_array(element_normalizer) {
  return (str) => parse(str, element_normalizer);
}
function normalize_numeric(numeric) {
  return numeric;
}
function normalize_date(date) {
  return date;
}
function normalize_timestamp(time) {
  return `${time.replace(" ", "T")}+00:00`;
}
function normalize_timestamptz(time) {
  return time.replace(" ", "T").replace(/[+-]\d{2}(:\d{2})?$/, "+00:00");
}
function normalize_time(time) {
  return time;
}
function normalize_timez(time) {
  return time.replace(/[+-]\d{2}(:\d{2})?$/, "");
}
function normalize_money(money) {
  return money.slice(1);
}
function normalize_xml(xml) {
  return xml;
}
function toJson(json) {
  return json;
}
var parsePgBytes = getTypeParser(ScalarColumnType.BYTEA);
var normalizeByteaArray = getTypeParser(ArrayColumnType.BYTEA_ARRAY);
function convertBytes(serializedBytes) {
  return parsePgBytes(serializedBytes);
}
function normalizeBit(bit) {
  return bit;
}
var customParsers = {
  [ScalarColumnType.NUMERIC]: normalize_numeric,
  [ArrayColumnType.NUMERIC_ARRAY]: normalize_array(normalize_numeric),
  [ScalarColumnType.TIME]: normalize_time,
  [ArrayColumnType.TIME_ARRAY]: normalize_array(normalize_time),
  [ScalarColumnType.TIMETZ]: normalize_timez,
  [ScalarColumnType.DATE]: normalize_date,
  [ArrayColumnType.DATE_ARRAY]: normalize_array(normalize_date),
  [ScalarColumnType.TIMESTAMP]: normalize_timestamp,
  [ArrayColumnType.TIMESTAMP_ARRAY]: normalize_array(normalize_timestamp),
  [ScalarColumnType.TIMESTAMPTZ]: normalize_timestamptz,
  [ArrayColumnType.TIMESTAMPTZ_ARRAY]: normalize_array(normalize_timestamptz),
  [ScalarColumnType.MONEY]: normalize_money,
  [ArrayColumnType.MONEY_ARRAY]: normalize_array(normalize_money),
  [ScalarColumnType.JSON]: toJson,
  [ArrayColumnType.JSON_ARRAY]: normalize_array(toJson),
  [ScalarColumnType.JSONB]: toJson,
  [ArrayColumnType.JSONB_ARRAY]: normalize_array(toJson),
  [ScalarColumnType.BYTEA]: convertBytes,
  [ArrayColumnType.BYTEA_ARRAY]: normalizeByteaArray,
  [ArrayColumnType.BIT_ARRAY]: normalize_array(normalizeBit),
  [ArrayColumnType.VARBIT_ARRAY]: normalize_array(normalizeBit),
  [ArrayColumnType.XML_ARRAY]: normalize_array(normalize_xml)
};
function mapArg(arg, argType) {
  if (arg === null) {
    return null;
  }
  if (Array.isArray(arg) && argType.arity === "list") {
    return arg.map((value) => mapArg(value, argType));
  }
  if (typeof arg === "string" && argType.scalarType === "datetime") {
    arg = new Date(arg);
  }
  if (arg instanceof Date) {
    switch (argType.dbType) {
      case "TIME":
      case "TIMETZ":
        return formatTime(arg);
      case "DATE":
        return formatDate(arg);
      default:
        return formatDateTime(arg);
    }
  }
  if (typeof arg === "string" && argType.scalarType === "bytes") {
    return Buffer.from(arg, "base64");
  }
  if (ArrayBuffer.isView(arg)) {
    return new Uint8Array(arg.buffer, arg.byteOffset, arg.byteLength);
  }
  return arg;
}
function formatDateTime(date) {
  const pad = (n, z2 = 2) => String(n).padStart(z2, "0");
  const ms = date.getUTCMilliseconds();
  return pad(date.getUTCFullYear(), 4) + "-" + pad(date.getUTCMonth() + 1) + "-" + pad(date.getUTCDate()) + " " + pad(date.getUTCHours()) + ":" + pad(date.getUTCMinutes()) + ":" + pad(date.getUTCSeconds()) + (ms ? "." + String(ms).padStart(3, "0") : "");
}
function formatDate(date) {
  const pad = (n, z2 = 2) => String(n).padStart(z2, "0");
  return pad(date.getUTCFullYear(), 4) + "-" + pad(date.getUTCMonth() + 1) + "-" + pad(date.getUTCDate());
}
function formatTime(date) {
  const pad = (n, z2 = 2) => String(n).padStart(z2, "0");
  const ms = date.getUTCMilliseconds();
  return pad(date.getUTCHours()) + ":" + pad(date.getUTCMinutes()) + ":" + pad(date.getUTCSeconds()) + (ms ? "." + String(ms).padStart(3, "0") : "");
}
var TLS_ERRORS = /* @__PURE__ */ new Set([
  "UNABLE_TO_GET_ISSUER_CERT",
  "UNABLE_TO_GET_CRL",
  "UNABLE_TO_DECRYPT_CERT_SIGNATURE",
  "UNABLE_TO_DECRYPT_CRL_SIGNATURE",
  "UNABLE_TO_DECODE_ISSUER_PUBLIC_KEY",
  "CERT_SIGNATURE_FAILURE",
  "CRL_SIGNATURE_FAILURE",
  "CERT_NOT_YET_VALID",
  "CERT_HAS_EXPIRED",
  "CRL_NOT_YET_VALID",
  "CRL_HAS_EXPIRED",
  "ERROR_IN_CERT_NOT_BEFORE_FIELD",
  "ERROR_IN_CERT_NOT_AFTER_FIELD",
  "ERROR_IN_CRL_LAST_UPDATE_FIELD",
  "ERROR_IN_CRL_NEXT_UPDATE_FIELD",
  "DEPTH_ZERO_SELF_SIGNED_CERT",
  "SELF_SIGNED_CERT_IN_CHAIN",
  "UNABLE_TO_GET_ISSUER_CERT_LOCALLY",
  "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
  "CERT_CHAIN_TOO_LONG",
  "CERT_REVOKED",
  "INVALID_CA",
  "INVALID_PURPOSE",
  "CERT_UNTRUSTED",
  "CERT_REJECTED",
  "HOSTNAME_MISMATCH",
  "ERR_TLS_CERT_ALTNAME_FORMAT",
  "ERR_TLS_CERT_ALTNAME_INVALID"
]);
var SOCKET_ERRORS = /* @__PURE__ */ new Set(["ENOTFOUND", "ECONNREFUSED", "ECONNRESET", "ETIMEDOUT"]);
function convertDriverError(error) {
  if (isSocketError(error)) {
    return mapSocketError(error);
  }
  if (isTlsError(error)) {
    return {
      kind: "TlsConnectionError",
      reason: error.message
    };
  }
  if (isDriverError(error)) {
    return {
      originalCode: error.code,
      originalMessage: error.message,
      ...mapDriverError(error)
    };
  }
  throw error;
}
function mapDriverError(error) {
  var _a4, _b2, _c4, _d3, _e9, _f2, _g2, _h2, _i5, _j2, _k2, _l6;
  switch (error.code) {
    case "22001":
      return {
        kind: "LengthMismatch",
        column: error.column
      };
    case "22003":
      return {
        kind: "ValueOutOfRange",
        cause: error.message
      };
    case "22P02":
      return {
        kind: "InvalidInputValue",
        message: error.message
      };
    case "23505": {
      const fields = (_c4 = (_b2 = (_a4 = error.detail) == null ? void 0 : _a4.match(/Key \(([^)]+)\)/)) == null ? void 0 : _b2.at(1)) == null ? void 0 : _c4.split(", ");
      return {
        kind: "UniqueConstraintViolation",
        constraint: fields !== void 0 ? { fields } : void 0
      };
    }
    case "23502": {
      const fields = (_f2 = (_e9 = (_d3 = error.detail) == null ? void 0 : _d3.match(/Key \(([^)]+)\)/)) == null ? void 0 : _e9.at(1)) == null ? void 0 : _f2.split(", ");
      return {
        kind: "NullConstraintViolation",
        constraint: fields !== void 0 ? { fields } : void 0
      };
    }
    case "23503": {
      let constraint;
      if (error.column) {
        constraint = { fields: [error.column] };
      } else if (error.constraint) {
        constraint = { index: error.constraint };
      }
      return {
        kind: "ForeignKeyConstraintViolation",
        constraint
      };
    }
    case "3D000":
      return {
        kind: "DatabaseDoesNotExist",
        db: (_g2 = error.message.split(" ").at(1)) == null ? void 0 : _g2.split('"').at(1)
      };
    case "28000":
      return {
        kind: "DatabaseAccessDenied",
        db: (_h2 = error.message.split(",").find((s) => s.startsWith(" database"))) == null ? void 0 : _h2.split('"').at(1)
      };
    case "28P01":
      return {
        kind: "AuthenticationFailed",
        user: (_i5 = error.message.split(" ").pop()) == null ? void 0 : _i5.split('"').at(1)
      };
    case "40001":
      return {
        kind: "TransactionWriteConflict"
      };
    case "42P01":
      return {
        kind: "TableDoesNotExist",
        table: (_j2 = error.message.split(" ").at(1)) == null ? void 0 : _j2.split('"').at(1)
      };
    case "42703":
      return {
        kind: "ColumnNotFound",
        column: (_k2 = error.message.split(" ").at(1)) == null ? void 0 : _k2.split('"').at(1)
      };
    case "42P04":
      return {
        kind: "DatabaseAlreadyExists",
        db: (_l6 = error.message.split(" ").at(1)) == null ? void 0 : _l6.split('"').at(1)
      };
    case "53300":
      return {
        kind: "TooManyConnections",
        cause: error.message
      };
    default:
      return {
        kind: "postgres",
        code: error.code ?? "N/A",
        severity: error.severity ?? "N/A",
        message: error.message,
        detail: error.detail,
        column: error.column,
        hint: error.hint
      };
  }
}
function isDriverError(error) {
  return typeof error.code === "string" && typeof error.message === "string" && typeof error.severity === "string" && (typeof error.detail === "string" || error.detail === void 0) && (typeof error.column === "string" || error.column === void 0) && (typeof error.hint === "string" || error.hint === void 0);
}
function mapSocketError(error) {
  switch (error.code) {
    case "ENOTFOUND":
    case "ECONNREFUSED":
      return {
        kind: "DatabaseNotReachable",
        host: error.address ?? error.hostname,
        port: error.port
      };
    case "ECONNRESET":
      return {
        kind: "ConnectionClosed"
      };
    case "ETIMEDOUT":
      return {
        kind: "SocketTimeout"
      };
  }
}
function isSocketError(error) {
  return typeof error.code === "string" && typeof error.syscall === "string" && typeof error.errno === "number" && SOCKET_ERRORS.has(error.code);
}
function isTlsError(error) {
  if (typeof error.code === "string") {
    return TLS_ERRORS.has(error.code);
  }
  switch (error.message) {
    case "The server does not support SSL connections":
    case "There was an error establishing an SSL connection":
      return true;
  }
  return false;
}
var types2 = pg2.types;
var debug = Debug("prisma:driver-adapter:pg");
var PgQueryable = class {
  constructor(client2, pgOptions) {
    __publicField(this, "provider", "postgres");
    __publicField(this, "adapterName", name);
    this.client = client2;
    this.pgOptions = pgOptions;
  }
  /**
   * Execute a query given as SQL, interpolating the given parameters.
   */
  async queryRaw(query) {
    var _a4;
    const tag2 = "[js::query_raw]";
    debug(`${tag2} %O`, query);
    const { fields, rows } = await this.performIO(query);
    const columnNames = fields.map((field) => field.name);
    let columnTypes = [];
    try {
      columnTypes = fields.map((field) => fieldToColumnType(field.dataTypeID));
    } catch (e7) {
      if (e7 instanceof UnsupportedNativeDataType) {
        throw new DriverAdapterError({
          kind: "UnsupportedNativeDataType",
          type: e7.type
        });
      }
      throw e7;
    }
    const udtParser = (_a4 = this.pgOptions) == null ? void 0 : _a4.userDefinedTypeParser;
    if (udtParser) {
      for (let i = 0; i < fields.length; i++) {
        const field = fields[i];
        if (field.dataTypeID >= FIRST_NORMAL_OBJECT_ID && !Object.hasOwn(customParsers, field.dataTypeID)) {
          for (let j2 = 0; j2 < rows.length; j2++) {
            rows[j2][i] = await udtParser(field.dataTypeID, rows[j2][i], this);
          }
        }
      }
    }
    return {
      columnNames,
      columnTypes,
      rows
    };
  }
  /**
   * Execute a query given as SQL, interpolating the given parameters and
   * returning the number of affected rows.
   * Note: Queryable expects a u64, but napi.rs only supports u32.
   */
  async executeRaw(query) {
    const tag2 = "[js::execute_raw]";
    debug(`${tag2} %O`, query);
    return (await this.performIO(query)).rowCount ?? 0;
  }
  /**
   * Run a query against the database, returning the result set.
   * Should the query fail due to a connection error, the connection is
   * marked as unhealthy.
   */
  async performIO(query) {
    const { sql: sql2, args } = query;
    const values = args.map((arg, i) => mapArg(arg, query.argTypes[i]));
    try {
      const result = await this.client.query(
        {
          text: sql2,
          values,
          rowMode: "array",
          types: {
            // This is the error expected:
            // No overload matches this call.
            // The last overload gave the following error.
            // Type '(oid: number, format?: any) => (json: string) => unknown' is not assignable to type '{ <T>(oid: number): TypeParser<string, string | T>; <T>(oid: number, format: "text"): TypeParser<string, string | T>; <T>(oid: number, format: "binary"): TypeParser<...>; }'.
            //   Type '(json: string) => unknown' is not assignable to type 'TypeParser<Buffer, any>'.
            //     Types of parameters 'json' and 'value' are incompatible.
            //       Type 'Buffer' is not assignable to type 'string'.ts(2769)
            //
            // Because pg-types types expect us to handle both binary and text protocol versions,
            // where as far we can see, pg will ever pass only text version.
            //
            // @ts-expect-error
            getTypeParser: (oid, format) => {
              if (format === "text" && customParsers[oid]) {
                return customParsers[oid];
              }
              return types2.getTypeParser(oid, format);
            }
          }
        },
        values
      );
      return result;
    } catch (e7) {
      this.onError(e7);
    }
  }
  onError(error) {
    debug("Error in performIO: %O", error);
    throw new DriverAdapterError(convertDriverError(error));
  }
};
var PgTransaction = class extends PgQueryable {
  constructor(client2, options2, pgOptions, cleanup) {
    super(client2, pgOptions);
    this.options = options2;
    this.pgOptions = pgOptions;
    this.cleanup = cleanup;
  }
  async commit() {
    var _a4;
    debug(`[js::commit]`);
    (_a4 = this.cleanup) == null ? void 0 : _a4.call(this);
    this.client.release();
  }
  async rollback() {
    var _a4;
    debug(`[js::rollback]`);
    (_a4 = this.cleanup) == null ? void 0 : _a4.call(this);
    this.client.release();
  }
};
var PrismaPgAdapter = class extends PgQueryable {
  constructor(client2, pgOptions, release) {
    super(client2);
    this.pgOptions = pgOptions;
    this.release = release;
  }
  async startTransaction(isolationLevel) {
    const options2 = {
      usePhantomQuery: false
    };
    const tag2 = "[js::startTransaction]";
    debug("%s options: %O", tag2, options2);
    const conn = await this.client.connect().catch((error) => this.onError(error));
    const onError = (err) => {
      var _a4, _b2;
      debug(`Error from pool connection: ${err.message} %O`, err);
      (_b2 = (_a4 = this.pgOptions) == null ? void 0 : _a4.onConnectionError) == null ? void 0 : _b2.call(_a4, err);
    };
    conn.on("error", onError);
    const cleanup = () => {
      conn.removeListener("error", onError);
    };
    try {
      const tx = new PgTransaction(conn, options2, this.pgOptions, cleanup);
      await tx.executeRaw({ sql: "BEGIN", args: [], argTypes: [] });
      if (isolationLevel) {
        await tx.executeRaw({
          sql: `SET TRANSACTION ISOLATION LEVEL ${isolationLevel}`,
          args: [],
          argTypes: []
        });
      }
      return tx;
    } catch (error) {
      cleanup();
      conn.release(error);
      this.onError(error);
    }
  }
  async executeScript(script) {
    const statements = script.split(";").map((stmt) => stmt.trim()).filter((stmt) => stmt.length > 0);
    for (const stmt of statements) {
      try {
        await this.client.query(stmt);
      } catch (error) {
        this.onError(error);
      }
    }
  }
  getConnectionInfo() {
    var _a4;
    return {
      schemaName: (_a4 = this.pgOptions) == null ? void 0 : _a4.schema,
      supportsRelationJoins: true
    };
  }
  async dispose() {
    var _a4;
    return (_a4 = this.release) == null ? void 0 : _a4.call(this);
  }
  underlyingDriver() {
    return this.client;
  }
};
var PrismaPgAdapterFactory = class {
  constructor(poolOrConfig, options2) {
    __publicField(this, "provider", "postgres");
    __publicField(this, "adapterName", name);
    __publicField(this, "config");
    __publicField(this, "externalPool");
    this.options = options2;
    if (poolOrConfig instanceof pg2.Pool) {
      this.externalPool = poolOrConfig;
      this.config = poolOrConfig.options;
    } else {
      this.externalPool = null;
      this.config = poolOrConfig;
    }
  }
  async connect() {
    const client2 = this.externalPool ?? new pg2.Pool(this.config);
    const onIdleClientError = (err) => {
      var _a4, _b2;
      debug(`Error from idle pool client: ${err.message} %O`, err);
      (_b2 = (_a4 = this.options) == null ? void 0 : _a4.onPoolError) == null ? void 0 : _b2.call(_a4, err);
    };
    client2.on("error", onIdleClientError);
    return new PrismaPgAdapter(client2, this.options, async () => {
      var _a4;
      if (this.externalPool) {
        if ((_a4 = this.options) == null ? void 0 : _a4.disposeExternalPool) {
          await this.externalPool.end();
          this.externalPool = null;
        } else {
          this.externalPool.removeListener("error", onIdleClientError);
        }
      } else {
        await client2.end();
      }
    });
  }
  async connectToShadowDb() {
    const conn = await this.connect();
    const database = `prisma_migrate_shadow_db_${globalThis.crypto.randomUUID()}`;
    await conn.executeScript(`CREATE DATABASE "${database}"`);
    const client2 = new pg2.Pool({ ...this.config, database });
    return new PrismaPgAdapter(client2, void 0, async () => {
      await conn.executeScript(`DROP DATABASE "${database}"`);
      await client2.end();
    });
  }
};
var __defProp2 = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name2 in all)
    __defProp2(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to2, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to2, key) && key !== except)
        __defProp2(to2, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to2;
};
var __toCommonJS = (mod2) => __copyProps(__defProp2({}, "__esModule", { value: true }), mod2);
var index_exports = {};
__export(index_exports, {
  AnyNull: () => AnyNull,
  AnyNullClass: () => AnyNullClass,
  DbNull: () => DbNull,
  DbNullClass: () => DbNullClass,
  Decimal: () => Decimal,
  JsonNull: () => JsonNull,
  JsonNullClass: () => JsonNullClass,
  NullTypes: () => NullTypes,
  ObjectEnumValue: () => ObjectEnumValue,
  PrismaClientInitializationError: () => PrismaClientInitializationError,
  PrismaClientKnownRequestError: () => PrismaClientKnownRequestError,
  PrismaClientRustError: () => PrismaClientRustError,
  PrismaClientRustPanicError: () => PrismaClientRustPanicError,
  PrismaClientUnknownRequestError: () => PrismaClientUnknownRequestError,
  PrismaClientValidationError: () => PrismaClientValidationError,
  Sql: () => Sql,
  empty: () => empty,
  hasBatchIndex: () => hasBatchIndex,
  isAnyNull: () => isAnyNull,
  isDbNull: () => isDbNull,
  isJsonNull: () => isJsonNull,
  join: () => join,
  raw: () => raw,
  sql: () => sql
});
var dist = __toCommonJS(index_exports);
function hasBatchIndex(value) {
  return typeof value["batchRequestIdx"] === "number";
}
function setClassName(classObject, name2) {
  Object.defineProperty(classObject, "name", {
    value: name2,
    configurable: true
  });
}
var PrismaClientInitializationError = class _PrismaClientInitializationError extends Error {
  constructor(message, clientVersion, errorCode) {
    super(message);
    __publicField(this, "clientVersion");
    __publicField(this, "errorCode");
    __publicField(this, "retryable");
    this.name = "PrismaClientInitializationError";
    this.clientVersion = clientVersion;
    this.errorCode = errorCode;
    Error.captureStackTrace(_PrismaClientInitializationError);
  }
  get [Symbol.toStringTag]() {
    return "PrismaClientInitializationError";
  }
};
setClassName(PrismaClientInitializationError, "PrismaClientInitializationError");
var PrismaClientKnownRequestError = class extends Error {
  constructor(message, { code, clientVersion, meta, batchRequestIdx }) {
    super(message);
    __publicField(this, "code");
    __publicField(this, "meta");
    __publicField(this, "clientVersion");
    __publicField(this, "batchRequestIdx");
    this.name = "PrismaClientKnownRequestError";
    this.code = code;
    this.clientVersion = clientVersion;
    this.meta = meta;
    Object.defineProperty(this, "batchRequestIdx", {
      value: batchRequestIdx,
      enumerable: false,
      writable: true
    });
  }
  get [Symbol.toStringTag]() {
    return "PrismaClientKnownRequestError";
  }
};
setClassName(PrismaClientKnownRequestError, "PrismaClientKnownRequestError");
function getBacktrace(log3) {
  var _a4, _b2, _c4, _d3, _e9, _f2, _g2;
  if ((_a4 = log3.fields) == null ? void 0 : _a4.message) {
    let str = (_b2 = log3.fields) == null ? void 0 : _b2.message;
    if ((_c4 = log3.fields) == null ? void 0 : _c4.file) {
      str += ` in ${log3.fields.file}`;
      if ((_d3 = log3.fields) == null ? void 0 : _d3.line) {
        str += `:${log3.fields.line}`;
      }
      if ((_e9 = log3.fields) == null ? void 0 : _e9.column) {
        str += `:${log3.fields.column}`;
      }
    }
    if ((_f2 = log3.fields) == null ? void 0 : _f2.reason) {
      str += `
${(_g2 = log3.fields) == null ? void 0 : _g2.reason}`;
    }
    return str;
  }
  return "Unknown error";
}
function isPanic(err) {
  var _a4;
  return ((_a4 = err.fields) == null ? void 0 : _a4.message) === "PANIC";
}
var PrismaClientRustError = class extends Error {
  constructor({ clientVersion, error }) {
    const backtrace = getBacktrace(error);
    super(backtrace ?? "Unknown error");
    __publicField(this, "clientVersion");
    __publicField(this, "_isPanic");
    this._isPanic = isPanic(error);
    this.clientVersion = clientVersion;
  }
  get [Symbol.toStringTag]() {
    return "PrismaClientRustError";
  }
  isPanic() {
    return this._isPanic;
  }
};
setClassName(PrismaClientRustError, "PrismaClientRustError");
var PrismaClientRustPanicError = class extends Error {
  constructor(message, clientVersion) {
    super(message);
    __publicField(this, "clientVersion");
    this.name = "PrismaClientRustPanicError";
    this.clientVersion = clientVersion;
  }
  get [Symbol.toStringTag]() {
    return "PrismaClientRustPanicError";
  }
};
setClassName(PrismaClientRustPanicError, "PrismaClientRustPanicError");
var PrismaClientUnknownRequestError = class extends Error {
  constructor(message, { clientVersion, batchRequestIdx }) {
    super(message);
    __publicField(this, "clientVersion");
    __publicField(this, "batchRequestIdx");
    this.name = "PrismaClientUnknownRequestError";
    this.clientVersion = clientVersion;
    Object.defineProperty(this, "batchRequestIdx", {
      value: batchRequestIdx,
      writable: true,
      enumerable: false
    });
  }
  get [Symbol.toStringTag]() {
    return "PrismaClientUnknownRequestError";
  }
};
setClassName(PrismaClientUnknownRequestError, "PrismaClientUnknownRequestError");
var PrismaClientValidationError = class extends Error {
  constructor(message, { clientVersion }) {
    super(message);
    __publicField(this, "name", "PrismaClientValidationError");
    __publicField(this, "clientVersion");
    this.clientVersion = clientVersion;
  }
  get [Symbol.toStringTag]() {
    return "PrismaClientValidationError";
  }
};
setClassName(PrismaClientValidationError, "PrismaClientValidationError");
var secret = Symbol();
var representations = /* @__PURE__ */ new WeakMap();
var ObjectEnumValue = class {
  constructor(arg) {
    if (arg === secret) {
      representations.set(this, `Prisma.${this._getName()}`);
    } else {
      representations.set(this, `new Prisma.${this._getNamespace()}.${this._getName()}()`);
    }
  }
  _getName() {
    return this.constructor.name;
  }
  toString() {
    return representations.get(this);
  }
};
function setClassName2(classObject, name2) {
  Object.defineProperty(classObject, "name", {
    value: name2,
    configurable: true
  });
}
var NullTypesEnumValue = class extends ObjectEnumValue {
  _getNamespace() {
    return "NullTypes";
  }
};
var DbNullClass = (_b = class extends NullTypesEnumValue {
  constructor() {
    super(...arguments);
    // Phantom private property to prevent structural type equality
    // eslint-disable-next-line no-unused-private-class-members
    __privateAdd(this, __brand_DbNull);
  }
}, __brand_DbNull = new WeakMap(), _b);
setClassName2(DbNullClass, "DbNull");
var JsonNullClass = (_c2 = class extends NullTypesEnumValue {
  constructor() {
    super(...arguments);
    // Phantom private property to prevent structural type equality
    // eslint-disable-next-line no-unused-private-class-members
    __privateAdd(this, __brand_JsonNull);
  }
}, __brand_JsonNull = new WeakMap(), _c2);
setClassName2(JsonNullClass, "JsonNull");
var AnyNullClass = (_d2 = class extends NullTypesEnumValue {
  constructor() {
    super(...arguments);
    // Phantom private property to prevent structural type equality
    // eslint-disable-next-line no-unused-private-class-members
    __privateAdd(this, __brand_AnyNull);
  }
}, __brand_AnyNull = new WeakMap(), _d2);
setClassName2(AnyNullClass, "AnyNull");
var NullTypes = {
  DbNull: DbNullClass,
  JsonNull: JsonNullClass,
  AnyNull: AnyNullClass
};
var DbNull = new DbNullClass(secret);
var JsonNull = new JsonNullClass(secret);
var AnyNull = new AnyNullClass(secret);
function isDbNull(value) {
  return value === DbNull;
}
function isJsonNull(value) {
  return value === JsonNull;
}
function isAnyNull(value) {
  return value === AnyNull;
}
var EXP_LIMIT = 9e15;
var MAX_DIGITS = 1e9;
var NUMERALS = "0123456789abcdef";
var LN10 = "2.3025850929940456840179914546843642076011014886287729760333279009675726096773524802359972050895982983419677840422862486334095254650828067566662873690987816894829072083255546808437998948262331985283935053089653777326288461633662222876982198867465436674744042432743651550489343149393914796194044002221051017141748003688084012647080685567743216228355220114804663715659121373450747856947683463616792101806445070648000277502684916746550586856935673420670581136429224554405758925724208241314695689016758940256776311356919292033376587141660230105703089634572075440370847469940168269282808481184289314848524948644871927809676271275775397027668605952496716674183485704422507197965004714951050492214776567636938662976979522110718264549734772662425709429322582798502585509785265383207606726317164309505995087807523710333101197857547331541421808427543863591778117054309827482385045648019095610299291824318237525357709750539565187697510374970888692180205189339507238539205144634197265287286965110862571492198849978748873771345686209167058";
var PI = "3.1415926535897932384626433832795028841971693993751058209749445923078164062862089986280348253421170679821480865132823066470938446095505822317253594081284811174502841027019385211055596446229489549303819644288109756659334461284756482337867831652712019091456485669234603486104543266482133936072602491412737245870066063155881748815209209628292540917153643678925903600113305305488204665213841469519415116094330572703657595919530921861173819326117931051185480744623799627495673518857527248912279381830119491298336733624406566430860213949463952247371907021798609437027705392171762931767523846748184676694051320005681271452635608277857713427577896091736371787214684409012249534301465495853710507922796892589235420199561121290219608640344181598136297747713099605187072113499999983729780499510597317328160963185950244594553469083026425223082533446850352619311881710100031378387528865875332083814206171776691473035982534904287554687311595628638823537875937519577818577805321712268066130019278766111959092164201989380952572010654858632789";
var DEFAULTS = {
  // These values must be integers within the stated ranges (inclusive).
  // Most of these values can be changed at run-time using the `Decimal.config` method.
  // The maximum number of significant digits of the result of a calculation or base conversion.
  // E.g. `Decimal.config({ precision: 20 });`
  precision: 20,
  // 1 to MAX_DIGITS
  // The rounding mode used when rounding to `precision`.
  //
  // ROUND_UP         0 Away from zero.
  // ROUND_DOWN       1 Towards zero.
  // ROUND_CEIL       2 Towards +Infinity.
  // ROUND_FLOOR      3 Towards -Infinity.
  // ROUND_HALF_UP    4 Towards nearest neighbour. If equidistant, up.
  // ROUND_HALF_DOWN  5 Towards nearest neighbour. If equidistant, down.
  // ROUND_HALF_EVEN  6 Towards nearest neighbour. If equidistant, towards even neighbour.
  // ROUND_HALF_CEIL  7 Towards nearest neighbour. If equidistant, towards +Infinity.
  // ROUND_HALF_FLOOR 8 Towards nearest neighbour. If equidistant, towards -Infinity.
  //
  // E.g.
  // `Decimal.rounding = 4;`
  // `Decimal.rounding = Decimal.ROUND_HALF_UP;`
  rounding: 4,
  // 0 to 8
  // The modulo mode used when calculating the modulus: a mod n.
  // The quotient (q = a / n) is calculated according to the corresponding rounding mode.
  // The remainder (r) is calculated as: r = a - n * q.
  //
  // UP         0 The remainder is positive if the dividend is negative, else is negative.
  // DOWN       1 The remainder has the same sign as the dividend (JavaScript %).
  // FLOOR      3 The remainder has the same sign as the divisor (Python %).
  // HALF_EVEN  6 The IEEE 754 remainder function.
  // EUCLID     9 Euclidian division. q = sign(n) * floor(a / abs(n)). Always positive.
  //
  // Truncated division (1), floored division (3), the IEEE 754 remainder (6), and Euclidian
  // division (9) are commonly used for the modulus operation. The other rounding modes can also
  // be used, but they may not give useful results.
  modulo: 1,
  // 0 to 9
  // The exponent value at and beneath which `toString` returns exponential notation.
  // JavaScript numbers: -7
  toExpNeg: -7,
  // 0 to -EXP_LIMIT
  // The exponent value at and above which `toString` returns exponential notation.
  // JavaScript numbers: 21
  toExpPos: 21,
  // 0 to EXP_LIMIT
  // The minimum exponent value, beneath which underflow to zero occurs.
  // JavaScript numbers: -324  (5e-324)
  minE: -EXP_LIMIT,
  // -1 to -EXP_LIMIT
  // The maximum exponent value, above which overflow to Infinity occurs.
  // JavaScript numbers: 308  (1.7976931348623157e+308)
  maxE: EXP_LIMIT,
  // 1 to EXP_LIMIT
  // Whether to use cryptographically-secure random number generation, if available.
  crypto: false
  // true/false
};
var inexact;
var quadrant;
var external = true;
var decimalError = "[DecimalError] ";
var invalidArgument = decimalError + "Invalid argument: ";
var precisionLimitExceeded = decimalError + "Precision limit exceeded";
var cryptoUnavailable = decimalError + "crypto unavailable";
var tag = "[object Decimal]";
var mathfloor = Math.floor;
var mathpow = Math.pow;
var isBinary = /^0b([01]+(\.[01]*)?|\.[01]+)(p[+-]?\d+)?$/i;
var isHex = /^0x([0-9a-f]+(\.[0-9a-f]*)?|\.[0-9a-f]+)(p[+-]?\d+)?$/i;
var isOctal = /^0o([0-7]+(\.[0-7]*)?|\.[0-7]+)(p[+-]?\d+)?$/i;
var isDecimal = /^(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?$/i;
var BASE = 1e7;
var LOG_BASE = 7;
var MAX_SAFE_INTEGER = 9007199254740991;
var LN10_PRECISION = LN10.length - 1;
var PI_PRECISION = PI.length - 1;
var P = { toStringTag: tag };
P.absoluteValue = P.abs = function() {
  var x = new this.constructor(this);
  if (x.s < 0) x.s = 1;
  return finalise(x);
};
P.ceil = function() {
  return finalise(new this.constructor(this), this.e + 1, 2);
};
P.clampedTo = P.clamp = function(min2, max2) {
  var k2, x = this, Ctor = x.constructor;
  min2 = new Ctor(min2);
  max2 = new Ctor(max2);
  if (!min2.s || !max2.s) return new Ctor(NaN);
  if (min2.gt(max2)) throw Error(invalidArgument + max2);
  k2 = x.cmp(min2);
  return k2 < 0 ? min2 : x.cmp(max2) > 0 ? max2 : new Ctor(x);
};
P.comparedTo = P.cmp = function(y) {
  var i, j2, xdL, ydL, x = this, xd2 = x.d, yd2 = (y = new x.constructor(y)).d, xs = x.s, ys = y.s;
  if (!xd2 || !yd2) {
    return !xs || !ys ? NaN : xs !== ys ? xs : xd2 === yd2 ? 0 : !xd2 ^ xs < 0 ? 1 : -1;
  }
  if (!xd2[0] || !yd2[0]) return xd2[0] ? xs : yd2[0] ? -ys : 0;
  if (xs !== ys) return xs;
  if (x.e !== y.e) return x.e > y.e ^ xs < 0 ? 1 : -1;
  xdL = xd2.length;
  ydL = yd2.length;
  for (i = 0, j2 = xdL < ydL ? xdL : ydL; i < j2; ++i) {
    if (xd2[i] !== yd2[i]) return xd2[i] > yd2[i] ^ xs < 0 ? 1 : -1;
  }
  return xdL === ydL ? 0 : xdL > ydL ^ xs < 0 ? 1 : -1;
};
P.cosine = P.cos = function() {
  var pr2, rm, x = this, Ctor = x.constructor;
  if (!x.d) return new Ctor(NaN);
  if (!x.d[0]) return new Ctor(1);
  pr2 = Ctor.precision;
  rm = Ctor.rounding;
  Ctor.precision = pr2 + Math.max(x.e, x.sd()) + LOG_BASE;
  Ctor.rounding = 1;
  x = cosine(Ctor, toLessThanHalfPi(Ctor, x));
  Ctor.precision = pr2;
  Ctor.rounding = rm;
  return finalise(quadrant == 2 || quadrant == 3 ? x.neg() : x, pr2, rm, true);
};
P.cubeRoot = P.cbrt = function() {
  var e7, m, n, r, rep, s, sd2, t, t3, t3plusx, x = this, Ctor = x.constructor;
  if (!x.isFinite() || x.isZero()) return new Ctor(x);
  external = false;
  s = x.s * mathpow(x.s * x, 1 / 3);
  if (!s || Math.abs(s) == 1 / 0) {
    n = digitsToString(x.d);
    e7 = x.e;
    if (s = (e7 - n.length + 1) % 3) n += s == 1 || s == -2 ? "0" : "00";
    s = mathpow(n, 1 / 3);
    e7 = mathfloor((e7 + 1) / 3) - (e7 % 3 == (e7 < 0 ? -1 : 2));
    if (s == 1 / 0) {
      n = "5e" + e7;
    } else {
      n = s.toExponential();
      n = n.slice(0, n.indexOf("e") + 1) + e7;
    }
    r = new Ctor(n);
    r.s = x.s;
  } else {
    r = new Ctor(s.toString());
  }
  sd2 = (e7 = Ctor.precision) + 3;
  for (; ; ) {
    t = r;
    t3 = t.times(t).times(t);
    t3plusx = t3.plus(x);
    r = divide(t3plusx.plus(x).times(t), t3plusx.plus(t3), sd2 + 2, 1);
    if (digitsToString(t.d).slice(0, sd2) === (n = digitsToString(r.d)).slice(0, sd2)) {
      n = n.slice(sd2 - 3, sd2 + 1);
      if (n == "9999" || !rep && n == "4999") {
        if (!rep) {
          finalise(t, e7 + 1, 0);
          if (t.times(t).times(t).eq(x)) {
            r = t;
            break;
          }
        }
        sd2 += 4;
        rep = 1;
      } else {
        if (!+n || !+n.slice(1) && n.charAt(0) == "5") {
          finalise(r, e7 + 1, 1);
          m = !r.times(r).times(r).eq(x);
        }
        break;
      }
    }
  }
  external = true;
  return finalise(r, e7, Ctor.rounding, m);
};
P.decimalPlaces = P.dp = function() {
  var w2, d2 = this.d, n = NaN;
  if (d2) {
    w2 = d2.length - 1;
    n = (w2 - mathfloor(this.e / LOG_BASE)) * LOG_BASE;
    w2 = d2[w2];
    if (w2) for (; w2 % 10 == 0; w2 /= 10) n--;
    if (n < 0) n = 0;
  }
  return n;
};
P.dividedBy = P.div = function(y) {
  return divide(this, new this.constructor(y));
};
P.dividedToIntegerBy = P.divToInt = function(y) {
  var x = this, Ctor = x.constructor;
  return finalise(divide(x, new Ctor(y), 0, 1, 1), Ctor.precision, Ctor.rounding);
};
P.equals = P.eq = function(y) {
  return this.cmp(y) === 0;
};
P.floor = function() {
  return finalise(new this.constructor(this), this.e + 1, 3);
};
P.greaterThan = P.gt = function(y) {
  return this.cmp(y) > 0;
};
P.greaterThanOrEqualTo = P.gte = function(y) {
  var k2 = this.cmp(y);
  return k2 == 1 || k2 === 0;
};
P.hyperbolicCosine = P.cosh = function() {
  var k2, n, pr2, rm, len, x = this, Ctor = x.constructor, one = new Ctor(1);
  if (!x.isFinite()) return new Ctor(x.s ? 1 / 0 : NaN);
  if (x.isZero()) return one;
  pr2 = Ctor.precision;
  rm = Ctor.rounding;
  Ctor.precision = pr2 + Math.max(x.e, x.sd()) + 4;
  Ctor.rounding = 1;
  len = x.d.length;
  if (len < 32) {
    k2 = Math.ceil(len / 3);
    n = (1 / tinyPow(4, k2)).toString();
  } else {
    k2 = 16;
    n = "2.3283064365386962890625e-10";
  }
  x = taylorSeries(Ctor, 1, x.times(n), new Ctor(1), true);
  var cosh2_x, i = k2, d8 = new Ctor(8);
  for (; i--; ) {
    cosh2_x = x.times(x);
    x = one.minus(cosh2_x.times(d8.minus(cosh2_x.times(d8))));
  }
  return finalise(x, Ctor.precision = pr2, Ctor.rounding = rm, true);
};
P.hyperbolicSine = P.sinh = function() {
  var k2, pr2, rm, len, x = this, Ctor = x.constructor;
  if (!x.isFinite() || x.isZero()) return new Ctor(x);
  pr2 = Ctor.precision;
  rm = Ctor.rounding;
  Ctor.precision = pr2 + Math.max(x.e, x.sd()) + 4;
  Ctor.rounding = 1;
  len = x.d.length;
  if (len < 3) {
    x = taylorSeries(Ctor, 2, x, x, true);
  } else {
    k2 = 1.4 * Math.sqrt(len);
    k2 = k2 > 16 ? 16 : k2 | 0;
    x = x.times(1 / tinyPow(5, k2));
    x = taylorSeries(Ctor, 2, x, x, true);
    var sinh2_x, d5 = new Ctor(5), d16 = new Ctor(16), d20 = new Ctor(20);
    for (; k2--; ) {
      sinh2_x = x.times(x);
      x = x.times(d5.plus(sinh2_x.times(d16.times(sinh2_x).plus(d20))));
    }
  }
  Ctor.precision = pr2;
  Ctor.rounding = rm;
  return finalise(x, pr2, rm, true);
};
P.hyperbolicTangent = P.tanh = function() {
  var pr2, rm, x = this, Ctor = x.constructor;
  if (!x.isFinite()) return new Ctor(x.s);
  if (x.isZero()) return new Ctor(x);
  pr2 = Ctor.precision;
  rm = Ctor.rounding;
  Ctor.precision = pr2 + 7;
  Ctor.rounding = 1;
  return divide(x.sinh(), x.cosh(), Ctor.precision = pr2, Ctor.rounding = rm);
};
P.inverseCosine = P.acos = function() {
  var x = this, Ctor = x.constructor, k2 = x.abs().cmp(1), pr2 = Ctor.precision, rm = Ctor.rounding;
  if (k2 !== -1) {
    return k2 === 0 ? x.isNeg() ? getPi(Ctor, pr2, rm) : new Ctor(0) : new Ctor(NaN);
  }
  if (x.isZero()) return getPi(Ctor, pr2 + 4, rm).times(0.5);
  Ctor.precision = pr2 + 6;
  Ctor.rounding = 1;
  x = new Ctor(1).minus(x).div(x.plus(1)).sqrt().atan();
  Ctor.precision = pr2;
  Ctor.rounding = rm;
  return x.times(2);
};
P.inverseHyperbolicCosine = P.acosh = function() {
  var pr2, rm, x = this, Ctor = x.constructor;
  if (x.lte(1)) return new Ctor(x.eq(1) ? 0 : NaN);
  if (!x.isFinite()) return new Ctor(x);
  pr2 = Ctor.precision;
  rm = Ctor.rounding;
  Ctor.precision = pr2 + Math.max(Math.abs(x.e), x.sd()) + 4;
  Ctor.rounding = 1;
  external = false;
  x = x.times(x).minus(1).sqrt().plus(x);
  external = true;
  Ctor.precision = pr2;
  Ctor.rounding = rm;
  return x.ln();
};
P.inverseHyperbolicSine = P.asinh = function() {
  var pr2, rm, x = this, Ctor = x.constructor;
  if (!x.isFinite() || x.isZero()) return new Ctor(x);
  pr2 = Ctor.precision;
  rm = Ctor.rounding;
  Ctor.precision = pr2 + 2 * Math.max(Math.abs(x.e), x.sd()) + 6;
  Ctor.rounding = 1;
  external = false;
  x = x.times(x).plus(1).sqrt().plus(x);
  external = true;
  Ctor.precision = pr2;
  Ctor.rounding = rm;
  return x.ln();
};
P.inverseHyperbolicTangent = P.atanh = function() {
  var pr2, rm, wpr, xsd, x = this, Ctor = x.constructor;
  if (!x.isFinite()) return new Ctor(NaN);
  if (x.e >= 0) return new Ctor(x.abs().eq(1) ? x.s / 0 : x.isZero() ? x : NaN);
  pr2 = Ctor.precision;
  rm = Ctor.rounding;
  xsd = x.sd();
  if (Math.max(xsd, pr2) < 2 * -x.e - 1) return finalise(new Ctor(x), pr2, rm, true);
  Ctor.precision = wpr = xsd - x.e;
  x = divide(x.plus(1), new Ctor(1).minus(x), wpr + pr2, 1);
  Ctor.precision = pr2 + 4;
  Ctor.rounding = 1;
  x = x.ln();
  Ctor.precision = pr2;
  Ctor.rounding = rm;
  return x.times(0.5);
};
P.inverseSine = P.asin = function() {
  var halfPi, k2, pr2, rm, x = this, Ctor = x.constructor;
  if (x.isZero()) return new Ctor(x);
  k2 = x.abs().cmp(1);
  pr2 = Ctor.precision;
  rm = Ctor.rounding;
  if (k2 !== -1) {
    if (k2 === 0) {
      halfPi = getPi(Ctor, pr2 + 4, rm).times(0.5);
      halfPi.s = x.s;
      return halfPi;
    }
    return new Ctor(NaN);
  }
  Ctor.precision = pr2 + 6;
  Ctor.rounding = 1;
  x = x.div(new Ctor(1).minus(x.times(x)).sqrt().plus(1)).atan();
  Ctor.precision = pr2;
  Ctor.rounding = rm;
  return x.times(2);
};
P.inverseTangent = P.atan = function() {
  var i, j2, k2, n, px, t, r, wpr, x2, x = this, Ctor = x.constructor, pr2 = Ctor.precision, rm = Ctor.rounding;
  if (!x.isFinite()) {
    if (!x.s) return new Ctor(NaN);
    if (pr2 + 4 <= PI_PRECISION) {
      r = getPi(Ctor, pr2 + 4, rm).times(0.5);
      r.s = x.s;
      return r;
    }
  } else if (x.isZero()) {
    return new Ctor(x);
  } else if (x.abs().eq(1) && pr2 + 4 <= PI_PRECISION) {
    r = getPi(Ctor, pr2 + 4, rm).times(0.25);
    r.s = x.s;
    return r;
  }
  Ctor.precision = wpr = pr2 + 10;
  Ctor.rounding = 1;
  k2 = Math.min(28, wpr / LOG_BASE + 2 | 0);
  for (i = k2; i; --i) x = x.div(x.times(x).plus(1).sqrt().plus(1));
  external = false;
  j2 = Math.ceil(wpr / LOG_BASE);
  n = 1;
  x2 = x.times(x);
  r = new Ctor(x);
  px = x;
  for (; i !== -1; ) {
    px = px.times(x2);
    t = r.minus(px.div(n += 2));
    px = px.times(x2);
    r = t.plus(px.div(n += 2));
    if (r.d[j2] !== void 0) for (i = j2; r.d[i] === t.d[i] && i--; ) ;
  }
  if (k2) r = r.times(2 << k2 - 1);
  external = true;
  return finalise(r, Ctor.precision = pr2, Ctor.rounding = rm, true);
};
P.isFinite = function() {
  return !!this.d;
};
P.isInteger = P.isInt = function() {
  return !!this.d && mathfloor(this.e / LOG_BASE) > this.d.length - 2;
};
P.isNaN = function() {
  return !this.s;
};
P.isNegative = P.isNeg = function() {
  return this.s < 0;
};
P.isPositive = P.isPos = function() {
  return this.s > 0;
};
P.isZero = function() {
  return !!this.d && this.d[0] === 0;
};
P.lessThan = P.lt = function(y) {
  return this.cmp(y) < 0;
};
P.lessThanOrEqualTo = P.lte = function(y) {
  return this.cmp(y) < 1;
};
P.logarithm = P.log = function(base) {
  var isBase10, d2, denominator, k2, inf, num, sd2, r, arg = this, Ctor = arg.constructor, pr2 = Ctor.precision, rm = Ctor.rounding, guard = 5;
  if (base == null) {
    base = new Ctor(10);
    isBase10 = true;
  } else {
    base = new Ctor(base);
    d2 = base.d;
    if (base.s < 0 || !d2 || !d2[0] || base.eq(1)) return new Ctor(NaN);
    isBase10 = base.eq(10);
  }
  d2 = arg.d;
  if (arg.s < 0 || !d2 || !d2[0] || arg.eq(1)) {
    return new Ctor(d2 && !d2[0] ? -1 / 0 : arg.s != 1 ? NaN : d2 ? 0 : 1 / 0);
  }
  if (isBase10) {
    if (d2.length > 1) {
      inf = true;
    } else {
      for (k2 = d2[0]; k2 % 10 === 0; ) k2 /= 10;
      inf = k2 !== 1;
    }
  }
  external = false;
  sd2 = pr2 + guard;
  num = naturalLogarithm(arg, sd2);
  denominator = isBase10 ? getLn10(Ctor, sd2 + 10) : naturalLogarithm(base, sd2);
  r = divide(num, denominator, sd2, 1);
  if (checkRoundingDigits(r.d, k2 = pr2, rm)) {
    do {
      sd2 += 10;
      num = naturalLogarithm(arg, sd2);
      denominator = isBase10 ? getLn10(Ctor, sd2 + 10) : naturalLogarithm(base, sd2);
      r = divide(num, denominator, sd2, 1);
      if (!inf) {
        if (+digitsToString(r.d).slice(k2 + 1, k2 + 15) + 1 == 1e14) {
          r = finalise(r, pr2 + 1, 0);
        }
        break;
      }
    } while (checkRoundingDigits(r.d, k2 += 10, rm));
  }
  external = true;
  return finalise(r, pr2, rm);
};
P.minus = P.sub = function(y) {
  var d2, e7, i, j2, k2, len, pr2, rm, xd2, xe2, xLTy, yd2, x = this, Ctor = x.constructor;
  y = new Ctor(y);
  if (!x.d || !y.d) {
    if (!x.s || !y.s) y = new Ctor(NaN);
    else if (x.d) y.s = -y.s;
    else y = new Ctor(y.d || x.s !== y.s ? x : NaN);
    return y;
  }
  if (x.s != y.s) {
    y.s = -y.s;
    return x.plus(y);
  }
  xd2 = x.d;
  yd2 = y.d;
  pr2 = Ctor.precision;
  rm = Ctor.rounding;
  if (!xd2[0] || !yd2[0]) {
    if (yd2[0]) y.s = -y.s;
    else if (xd2[0]) y = new Ctor(x);
    else return new Ctor(rm === 3 ? -0 : 0);
    return external ? finalise(y, pr2, rm) : y;
  }
  e7 = mathfloor(y.e / LOG_BASE);
  xe2 = mathfloor(x.e / LOG_BASE);
  xd2 = xd2.slice();
  k2 = xe2 - e7;
  if (k2) {
    xLTy = k2 < 0;
    if (xLTy) {
      d2 = xd2;
      k2 = -k2;
      len = yd2.length;
    } else {
      d2 = yd2;
      e7 = xe2;
      len = xd2.length;
    }
    i = Math.max(Math.ceil(pr2 / LOG_BASE), len) + 2;
    if (k2 > i) {
      k2 = i;
      d2.length = 1;
    }
    d2.reverse();
    for (i = k2; i--; ) d2.push(0);
    d2.reverse();
  } else {
    i = xd2.length;
    len = yd2.length;
    xLTy = i < len;
    if (xLTy) len = i;
    for (i = 0; i < len; i++) {
      if (xd2[i] != yd2[i]) {
        xLTy = xd2[i] < yd2[i];
        break;
      }
    }
    k2 = 0;
  }
  if (xLTy) {
    d2 = xd2;
    xd2 = yd2;
    yd2 = d2;
    y.s = -y.s;
  }
  len = xd2.length;
  for (i = yd2.length - len; i > 0; --i) xd2[len++] = 0;
  for (i = yd2.length; i > k2; ) {
    if (xd2[--i] < yd2[i]) {
      for (j2 = i; j2 && xd2[--j2] === 0; ) xd2[j2] = BASE - 1;
      --xd2[j2];
      xd2[i] += BASE;
    }
    xd2[i] -= yd2[i];
  }
  for (; xd2[--len] === 0; ) xd2.pop();
  for (; xd2[0] === 0; xd2.shift()) --e7;
  if (!xd2[0]) return new Ctor(rm === 3 ? -0 : 0);
  y.d = xd2;
  y.e = getBase10Exponent(xd2, e7);
  return external ? finalise(y, pr2, rm) : y;
};
P.modulo = P.mod = function(y) {
  var q, x = this, Ctor = x.constructor;
  y = new Ctor(y);
  if (!x.d || !y.s || y.d && !y.d[0]) return new Ctor(NaN);
  if (!y.d || x.d && !x.d[0]) {
    return finalise(new Ctor(x), Ctor.precision, Ctor.rounding);
  }
  external = false;
  if (Ctor.modulo == 9) {
    q = divide(x, y.abs(), 0, 3, 1);
    q.s *= y.s;
  } else {
    q = divide(x, y, 0, Ctor.modulo, 1);
  }
  q = q.times(y);
  external = true;
  return x.minus(q);
};
P.naturalExponential = P.exp = function() {
  return naturalExponential(this);
};
P.naturalLogarithm = P.ln = function() {
  return naturalLogarithm(this);
};
P.negated = P.neg = function() {
  var x = new this.constructor(this);
  x.s = -x.s;
  return finalise(x);
};
P.plus = P.add = function(y) {
  var carry, d2, e7, i, k2, len, pr2, rm, xd2, yd2, x = this, Ctor = x.constructor;
  y = new Ctor(y);
  if (!x.d || !y.d) {
    if (!x.s || !y.s) y = new Ctor(NaN);
    else if (!x.d) y = new Ctor(y.d || x.s === y.s ? x : NaN);
    return y;
  }
  if (x.s != y.s) {
    y.s = -y.s;
    return x.minus(y);
  }
  xd2 = x.d;
  yd2 = y.d;
  pr2 = Ctor.precision;
  rm = Ctor.rounding;
  if (!xd2[0] || !yd2[0]) {
    if (!yd2[0]) y = new Ctor(x);
    return external ? finalise(y, pr2, rm) : y;
  }
  k2 = mathfloor(x.e / LOG_BASE);
  e7 = mathfloor(y.e / LOG_BASE);
  xd2 = xd2.slice();
  i = k2 - e7;
  if (i) {
    if (i < 0) {
      d2 = xd2;
      i = -i;
      len = yd2.length;
    } else {
      d2 = yd2;
      e7 = k2;
      len = xd2.length;
    }
    k2 = Math.ceil(pr2 / LOG_BASE);
    len = k2 > len ? k2 + 1 : len + 1;
    if (i > len) {
      i = len;
      d2.length = 1;
    }
    d2.reverse();
    for (; i--; ) d2.push(0);
    d2.reverse();
  }
  len = xd2.length;
  i = yd2.length;
  if (len - i < 0) {
    i = len;
    d2 = yd2;
    yd2 = xd2;
    xd2 = d2;
  }
  for (carry = 0; i; ) {
    carry = (xd2[--i] = xd2[i] + yd2[i] + carry) / BASE | 0;
    xd2[i] %= BASE;
  }
  if (carry) {
    xd2.unshift(carry);
    ++e7;
  }
  for (len = xd2.length; xd2[--len] == 0; ) xd2.pop();
  y.d = xd2;
  y.e = getBase10Exponent(xd2, e7);
  return external ? finalise(y, pr2, rm) : y;
};
P.precision = P.sd = function(z2) {
  var k2, x = this;
  if (z2 !== void 0 && z2 !== !!z2 && z2 !== 1 && z2 !== 0) throw Error(invalidArgument + z2);
  if (x.d) {
    k2 = getPrecision(x.d);
    if (z2 && x.e + 1 > k2) k2 = x.e + 1;
  } else {
    k2 = NaN;
  }
  return k2;
};
P.round = function() {
  var x = this, Ctor = x.constructor;
  return finalise(new Ctor(x), x.e + 1, Ctor.rounding);
};
P.sine = P.sin = function() {
  var pr2, rm, x = this, Ctor = x.constructor;
  if (!x.isFinite()) return new Ctor(NaN);
  if (x.isZero()) return new Ctor(x);
  pr2 = Ctor.precision;
  rm = Ctor.rounding;
  Ctor.precision = pr2 + Math.max(x.e, x.sd()) + LOG_BASE;
  Ctor.rounding = 1;
  x = sine(Ctor, toLessThanHalfPi(Ctor, x));
  Ctor.precision = pr2;
  Ctor.rounding = rm;
  return finalise(quadrant > 2 ? x.neg() : x, pr2, rm, true);
};
P.squareRoot = P.sqrt = function() {
  var m, n, sd2, r, rep, t, x = this, d2 = x.d, e7 = x.e, s = x.s, Ctor = x.constructor;
  if (s !== 1 || !d2 || !d2[0]) {
    return new Ctor(!s || s < 0 && (!d2 || d2[0]) ? NaN : d2 ? x : 1 / 0);
  }
  external = false;
  s = Math.sqrt(+x);
  if (s == 0 || s == 1 / 0) {
    n = digitsToString(d2);
    if ((n.length + e7) % 2 == 0) n += "0";
    s = Math.sqrt(n);
    e7 = mathfloor((e7 + 1) / 2) - (e7 < 0 || e7 % 2);
    if (s == 1 / 0) {
      n = "5e" + e7;
    } else {
      n = s.toExponential();
      n = n.slice(0, n.indexOf("e") + 1) + e7;
    }
    r = new Ctor(n);
  } else {
    r = new Ctor(s.toString());
  }
  sd2 = (e7 = Ctor.precision) + 3;
  for (; ; ) {
    t = r;
    r = t.plus(divide(x, t, sd2 + 2, 1)).times(0.5);
    if (digitsToString(t.d).slice(0, sd2) === (n = digitsToString(r.d)).slice(0, sd2)) {
      n = n.slice(sd2 - 3, sd2 + 1);
      if (n == "9999" || !rep && n == "4999") {
        if (!rep) {
          finalise(t, e7 + 1, 0);
          if (t.times(t).eq(x)) {
            r = t;
            break;
          }
        }
        sd2 += 4;
        rep = 1;
      } else {
        if (!+n || !+n.slice(1) && n.charAt(0) == "5") {
          finalise(r, e7 + 1, 1);
          m = !r.times(r).eq(x);
        }
        break;
      }
    }
  }
  external = true;
  return finalise(r, e7, Ctor.rounding, m);
};
P.tangent = P.tan = function() {
  var pr2, rm, x = this, Ctor = x.constructor;
  if (!x.isFinite()) return new Ctor(NaN);
  if (x.isZero()) return new Ctor(x);
  pr2 = Ctor.precision;
  rm = Ctor.rounding;
  Ctor.precision = pr2 + 10;
  Ctor.rounding = 1;
  x = x.sin();
  x.s = 1;
  x = divide(x, new Ctor(1).minus(x.times(x)).sqrt(), pr2 + 10, 0);
  Ctor.precision = pr2;
  Ctor.rounding = rm;
  return finalise(quadrant == 2 || quadrant == 4 ? x.neg() : x, pr2, rm, true);
};
P.times = P.mul = function(y) {
  var carry, e7, i, k2, r, rL, t, xdL, ydL, x = this, Ctor = x.constructor, xd2 = x.d, yd2 = (y = new Ctor(y)).d;
  y.s *= x.s;
  if (!xd2 || !xd2[0] || !yd2 || !yd2[0]) {
    return new Ctor(!y.s || xd2 && !xd2[0] && !yd2 || yd2 && !yd2[0] && !xd2 ? NaN : !xd2 || !yd2 ? y.s / 0 : y.s * 0);
  }
  e7 = mathfloor(x.e / LOG_BASE) + mathfloor(y.e / LOG_BASE);
  xdL = xd2.length;
  ydL = yd2.length;
  if (xdL < ydL) {
    r = xd2;
    xd2 = yd2;
    yd2 = r;
    rL = xdL;
    xdL = ydL;
    ydL = rL;
  }
  r = [];
  rL = xdL + ydL;
  for (i = rL; i--; ) r.push(0);
  for (i = ydL; --i >= 0; ) {
    carry = 0;
    for (k2 = xdL + i; k2 > i; ) {
      t = r[k2] + yd2[i] * xd2[k2 - i - 1] + carry;
      r[k2--] = t % BASE | 0;
      carry = t / BASE | 0;
    }
    r[k2] = (r[k2] + carry) % BASE | 0;
  }
  for (; !r[--rL]; ) r.pop();
  if (carry) ++e7;
  else r.shift();
  y.d = r;
  y.e = getBase10Exponent(r, e7);
  return external ? finalise(y, Ctor.precision, Ctor.rounding) : y;
};
P.toBinary = function(sd2, rm) {
  return toStringBinary(this, 2, sd2, rm);
};
P.toDecimalPlaces = P.toDP = function(dp, rm) {
  var x = this, Ctor = x.constructor;
  x = new Ctor(x);
  if (dp === void 0) return x;
  checkInt32(dp, 0, MAX_DIGITS);
  if (rm === void 0) rm = Ctor.rounding;
  else checkInt32(rm, 0, 8);
  return finalise(x, dp + x.e + 1, rm);
};
P.toExponential = function(dp, rm) {
  var str, x = this, Ctor = x.constructor;
  if (dp === void 0) {
    str = finiteToString(x, true);
  } else {
    checkInt32(dp, 0, MAX_DIGITS);
    if (rm === void 0) rm = Ctor.rounding;
    else checkInt32(rm, 0, 8);
    x = finalise(new Ctor(x), dp + 1, rm);
    str = finiteToString(x, true, dp + 1);
  }
  return x.isNeg() && !x.isZero() ? "-" + str : str;
};
P.toFixed = function(dp, rm) {
  var str, y, x = this, Ctor = x.constructor;
  if (dp === void 0) {
    str = finiteToString(x);
  } else {
    checkInt32(dp, 0, MAX_DIGITS);
    if (rm === void 0) rm = Ctor.rounding;
    else checkInt32(rm, 0, 8);
    y = finalise(new Ctor(x), dp + x.e + 1, rm);
    str = finiteToString(y, false, dp + y.e + 1);
  }
  return x.isNeg() && !x.isZero() ? "-" + str : str;
};
P.toFraction = function(maxD) {
  var d2, d0, d1, d22, e7, k2, n, n0, n1, pr2, q, r, x = this, xd2 = x.d, Ctor = x.constructor;
  if (!xd2) return new Ctor(x);
  n1 = d0 = new Ctor(1);
  d1 = n0 = new Ctor(0);
  d2 = new Ctor(d1);
  e7 = d2.e = getPrecision(xd2) - x.e - 1;
  k2 = e7 % LOG_BASE;
  d2.d[0] = mathpow(10, k2 < 0 ? LOG_BASE + k2 : k2);
  if (maxD == null) {
    maxD = e7 > 0 ? d2 : n1;
  } else {
    n = new Ctor(maxD);
    if (!n.isInt() || n.lt(n1)) throw Error(invalidArgument + n);
    maxD = n.gt(d2) ? e7 > 0 ? d2 : n1 : n;
  }
  external = false;
  n = new Ctor(digitsToString(xd2));
  pr2 = Ctor.precision;
  Ctor.precision = e7 = xd2.length * LOG_BASE * 2;
  for (; ; ) {
    q = divide(n, d2, 0, 1, 1);
    d22 = d0.plus(q.times(d1));
    if (d22.cmp(maxD) == 1) break;
    d0 = d1;
    d1 = d22;
    d22 = n1;
    n1 = n0.plus(q.times(d22));
    n0 = d22;
    d22 = d2;
    d2 = n.minus(q.times(d22));
    n = d22;
  }
  d22 = divide(maxD.minus(d0), d1, 0, 1, 1);
  n0 = n0.plus(d22.times(n1));
  d0 = d0.plus(d22.times(d1));
  n0.s = n1.s = x.s;
  r = divide(n1, d1, e7, 1).minus(x).abs().cmp(divide(n0, d0, e7, 1).minus(x).abs()) < 1 ? [n1, d1] : [n0, d0];
  Ctor.precision = pr2;
  external = true;
  return r;
};
P.toHexadecimal = P.toHex = function(sd2, rm) {
  return toStringBinary(this, 16, sd2, rm);
};
P.toNearest = function(y, rm) {
  var x = this, Ctor = x.constructor;
  x = new Ctor(x);
  if (y == null) {
    if (!x.d) return x;
    y = new Ctor(1);
    rm = Ctor.rounding;
  } else {
    y = new Ctor(y);
    if (rm === void 0) {
      rm = Ctor.rounding;
    } else {
      checkInt32(rm, 0, 8);
    }
    if (!x.d) return y.s ? x : y;
    if (!y.d) {
      if (y.s) y.s = x.s;
      return y;
    }
  }
  if (y.d[0]) {
    external = false;
    x = divide(x, y, 0, rm, 1).times(y);
    external = true;
    finalise(x);
  } else {
    y.s = x.s;
    x = y;
  }
  return x;
};
P.toNumber = function() {
  return +this;
};
P.toOctal = function(sd2, rm) {
  return toStringBinary(this, 8, sd2, rm);
};
P.toPower = P.pow = function(y) {
  var e7, k2, pr2, r, rm, s, x = this, Ctor = x.constructor, yn2 = +(y = new Ctor(y));
  if (!x.d || !y.d || !x.d[0] || !y.d[0]) return new Ctor(mathpow(+x, yn2));
  x = new Ctor(x);
  if (x.eq(1)) return x;
  pr2 = Ctor.precision;
  rm = Ctor.rounding;
  if (y.eq(1)) return finalise(x, pr2, rm);
  e7 = mathfloor(y.e / LOG_BASE);
  if (e7 >= y.d.length - 1 && (k2 = yn2 < 0 ? -yn2 : yn2) <= MAX_SAFE_INTEGER) {
    r = intPow(Ctor, x, k2, pr2);
    return y.s < 0 ? new Ctor(1).div(r) : finalise(r, pr2, rm);
  }
  s = x.s;
  if (s < 0) {
    if (e7 < y.d.length - 1) return new Ctor(NaN);
    if ((y.d[e7] & 1) == 0) s = 1;
    if (x.e == 0 && x.d[0] == 1 && x.d.length == 1) {
      x.s = s;
      return x;
    }
  }
  k2 = mathpow(+x, yn2);
  e7 = k2 == 0 || !isFinite(k2) ? mathfloor(yn2 * (Math.log("0." + digitsToString(x.d)) / Math.LN10 + x.e + 1)) : new Ctor(k2 + "").e;
  if (e7 > Ctor.maxE + 1 || e7 < Ctor.minE - 1) return new Ctor(e7 > 0 ? s / 0 : 0);
  external = false;
  Ctor.rounding = x.s = 1;
  k2 = Math.min(12, (e7 + "").length);
  r = naturalExponential(y.times(naturalLogarithm(x, pr2 + k2)), pr2);
  if (r.d) {
    r = finalise(r, pr2 + 5, 1);
    if (checkRoundingDigits(r.d, pr2, rm)) {
      e7 = pr2 + 10;
      r = finalise(naturalExponential(y.times(naturalLogarithm(x, e7 + k2)), e7), e7 + 5, 1);
      if (+digitsToString(r.d).slice(pr2 + 1, pr2 + 15) + 1 == 1e14) {
        r = finalise(r, pr2 + 1, 0);
      }
    }
  }
  r.s = s;
  external = true;
  Ctor.rounding = rm;
  return finalise(r, pr2, rm);
};
P.toPrecision = function(sd2, rm) {
  var str, x = this, Ctor = x.constructor;
  if (sd2 === void 0) {
    str = finiteToString(x, x.e <= Ctor.toExpNeg || x.e >= Ctor.toExpPos);
  } else {
    checkInt32(sd2, 1, MAX_DIGITS);
    if (rm === void 0) rm = Ctor.rounding;
    else checkInt32(rm, 0, 8);
    x = finalise(new Ctor(x), sd2, rm);
    str = finiteToString(x, sd2 <= x.e || x.e <= Ctor.toExpNeg, sd2);
  }
  return x.isNeg() && !x.isZero() ? "-" + str : str;
};
P.toSignificantDigits = P.toSD = function(sd2, rm) {
  var x = this, Ctor = x.constructor;
  if (sd2 === void 0) {
    sd2 = Ctor.precision;
    rm = Ctor.rounding;
  } else {
    checkInt32(sd2, 1, MAX_DIGITS);
    if (rm === void 0) rm = Ctor.rounding;
    else checkInt32(rm, 0, 8);
  }
  return finalise(new Ctor(x), sd2, rm);
};
P.toString = function() {
  var x = this, Ctor = x.constructor, str = finiteToString(x, x.e <= Ctor.toExpNeg || x.e >= Ctor.toExpPos);
  return x.isNeg() && !x.isZero() ? "-" + str : str;
};
P.truncated = P.trunc = function() {
  return finalise(new this.constructor(this), this.e + 1, 1);
};
P.valueOf = P.toJSON = function() {
  var x = this, Ctor = x.constructor, str = finiteToString(x, x.e <= Ctor.toExpNeg || x.e >= Ctor.toExpPos);
  return x.isNeg() ? "-" + str : str;
};
function digitsToString(d2) {
  var i, k2, ws, indexOfLastWord = d2.length - 1, str = "", w2 = d2[0];
  if (indexOfLastWord > 0) {
    str += w2;
    for (i = 1; i < indexOfLastWord; i++) {
      ws = d2[i] + "";
      k2 = LOG_BASE - ws.length;
      if (k2) str += getZeroString(k2);
      str += ws;
    }
    w2 = d2[i];
    ws = w2 + "";
    k2 = LOG_BASE - ws.length;
    if (k2) str += getZeroString(k2);
  } else if (w2 === 0) {
    return "0";
  }
  for (; w2 % 10 === 0; ) w2 /= 10;
  return str + w2;
}
function checkInt32(i, min2, max2) {
  if (i !== ~~i || i < min2 || i > max2) {
    throw Error(invalidArgument + i);
  }
}
function checkRoundingDigits(d2, i, rm, repeating) {
  var di2, k2, r, rd2;
  for (k2 = d2[0]; k2 >= 10; k2 /= 10) --i;
  if (--i < 0) {
    i += LOG_BASE;
    di2 = 0;
  } else {
    di2 = Math.ceil((i + 1) / LOG_BASE);
    i %= LOG_BASE;
  }
  k2 = mathpow(10, LOG_BASE - i);
  rd2 = d2[di2] % k2 | 0;
  if (repeating == null) {
    if (i < 3) {
      if (i == 0) rd2 = rd2 / 100 | 0;
      else if (i == 1) rd2 = rd2 / 10 | 0;
      r = rm < 4 && rd2 == 99999 || rm > 3 && rd2 == 49999 || rd2 == 5e4 || rd2 == 0;
    } else {
      r = (rm < 4 && rd2 + 1 == k2 || rm > 3 && rd2 + 1 == k2 / 2) && (d2[di2 + 1] / k2 / 100 | 0) == mathpow(10, i - 2) - 1 || (rd2 == k2 / 2 || rd2 == 0) && (d2[di2 + 1] / k2 / 100 | 0) == 0;
    }
  } else {
    if (i < 4) {
      if (i == 0) rd2 = rd2 / 1e3 | 0;
      else if (i == 1) rd2 = rd2 / 100 | 0;
      else if (i == 2) rd2 = rd2 / 10 | 0;
      r = (repeating || rm < 4) && rd2 == 9999 || !repeating && rm > 3 && rd2 == 4999;
    } else {
      r = ((repeating || rm < 4) && rd2 + 1 == k2 || !repeating && rm > 3 && rd2 + 1 == k2 / 2) && (d2[di2 + 1] / k2 / 1e3 | 0) == mathpow(10, i - 3) - 1;
    }
  }
  return r;
}
function convertBase(str, baseIn, baseOut) {
  var j2, arr = [0], arrL, i = 0, strL = str.length;
  for (; i < strL; ) {
    for (arrL = arr.length; arrL--; ) arr[arrL] *= baseIn;
    arr[0] += NUMERALS.indexOf(str.charAt(i++));
    for (j2 = 0; j2 < arr.length; j2++) {
      if (arr[j2] > baseOut - 1) {
        if (arr[j2 + 1] === void 0) arr[j2 + 1] = 0;
        arr[j2 + 1] += arr[j2] / baseOut | 0;
        arr[j2] %= baseOut;
      }
    }
  }
  return arr.reverse();
}
function cosine(Ctor, x) {
  var k2, len, y;
  if (x.isZero()) return x;
  len = x.d.length;
  if (len < 32) {
    k2 = Math.ceil(len / 3);
    y = (1 / tinyPow(4, k2)).toString();
  } else {
    k2 = 16;
    y = "2.3283064365386962890625e-10";
  }
  Ctor.precision += k2;
  x = taylorSeries(Ctor, 1, x.times(y), new Ctor(1));
  for (var i = k2; i--; ) {
    var cos2x = x.times(x);
    x = cos2x.times(cos2x).minus(cos2x).times(8).plus(1);
  }
  Ctor.precision -= k2;
  return x;
}
var divide = /* @__PURE__ */ function() {
  function multiplyInteger(x, k2, base) {
    var temp, carry = 0, i = x.length;
    for (x = x.slice(); i--; ) {
      temp = x[i] * k2 + carry;
      x[i] = temp % base | 0;
      carry = temp / base | 0;
    }
    if (carry) x.unshift(carry);
    return x;
  }
  function compare(a, b2, aL, bL) {
    var i, r;
    if (aL != bL) {
      r = aL > bL ? 1 : -1;
    } else {
      for (i = r = 0; i < aL; i++) {
        if (a[i] != b2[i]) {
          r = a[i] > b2[i] ? 1 : -1;
          break;
        }
      }
    }
    return r;
  }
  function subtract(a, b2, aL, base) {
    var i = 0;
    for (; aL--; ) {
      a[aL] -= i;
      i = a[aL] < b2[aL] ? 1 : 0;
      a[aL] = i * base + a[aL] - b2[aL];
    }
    for (; !a[0] && a.length > 1; ) a.shift();
  }
  return function(x, y, pr2, rm, dp, base) {
    var cmp, e7, i, k2, logBase, more, prod, prodL, q, qd2, rem, remL, rem0, sd2, t, xi2, xL, yd0, yL, yz, Ctor = x.constructor, sign2 = x.s == y.s ? 1 : -1, xd2 = x.d, yd2 = y.d;
    if (!xd2 || !xd2[0] || !yd2 || !yd2[0]) {
      return new Ctor(
        // Return NaN if either NaN, or both Infinity or 0.
        !x.s || !y.s || (xd2 ? yd2 && xd2[0] == yd2[0] : !yd2) ? NaN : (
          // Return ±0 if x is 0 or y is ±Infinity, or return ±Infinity as y is 0.
          xd2 && xd2[0] == 0 || !yd2 ? sign2 * 0 : sign2 / 0
        )
      );
    }
    if (base) {
      logBase = 1;
      e7 = x.e - y.e;
    } else {
      base = BASE;
      logBase = LOG_BASE;
      e7 = mathfloor(x.e / logBase) - mathfloor(y.e / logBase);
    }
    yL = yd2.length;
    xL = xd2.length;
    q = new Ctor(sign2);
    qd2 = q.d = [];
    for (i = 0; yd2[i] == (xd2[i] || 0); i++) ;
    if (yd2[i] > (xd2[i] || 0)) e7--;
    if (pr2 == null) {
      sd2 = pr2 = Ctor.precision;
      rm = Ctor.rounding;
    } else if (dp) {
      sd2 = pr2 + (x.e - y.e) + 1;
    } else {
      sd2 = pr2;
    }
    if (sd2 < 0) {
      qd2.push(1);
      more = true;
    } else {
      sd2 = sd2 / logBase + 2 | 0;
      i = 0;
      if (yL == 1) {
        k2 = 0;
        yd2 = yd2[0];
        sd2++;
        for (; (i < xL || k2) && sd2--; i++) {
          t = k2 * base + (xd2[i] || 0);
          qd2[i] = t / yd2 | 0;
          k2 = t % yd2 | 0;
        }
        more = k2 || i < xL;
      } else {
        k2 = base / (yd2[0] + 1) | 0;
        if (k2 > 1) {
          yd2 = multiplyInteger(yd2, k2, base);
          xd2 = multiplyInteger(xd2, k2, base);
          yL = yd2.length;
          xL = xd2.length;
        }
        xi2 = yL;
        rem = xd2.slice(0, yL);
        remL = rem.length;
        for (; remL < yL; ) rem[remL++] = 0;
        yz = yd2.slice();
        yz.unshift(0);
        yd0 = yd2[0];
        if (yd2[1] >= base / 2) ++yd0;
        do {
          k2 = 0;
          cmp = compare(yd2, rem, yL, remL);
          if (cmp < 0) {
            rem0 = rem[0];
            if (yL != remL) rem0 = rem0 * base + (rem[1] || 0);
            k2 = rem0 / yd0 | 0;
            if (k2 > 1) {
              if (k2 >= base) k2 = base - 1;
              prod = multiplyInteger(yd2, k2, base);
              prodL = prod.length;
              remL = rem.length;
              cmp = compare(prod, rem, prodL, remL);
              if (cmp == 1) {
                k2--;
                subtract(prod, yL < prodL ? yz : yd2, prodL, base);
              }
            } else {
              if (k2 == 0) cmp = k2 = 1;
              prod = yd2.slice();
            }
            prodL = prod.length;
            if (prodL < remL) prod.unshift(0);
            subtract(rem, prod, remL, base);
            if (cmp == -1) {
              remL = rem.length;
              cmp = compare(yd2, rem, yL, remL);
              if (cmp < 1) {
                k2++;
                subtract(rem, yL < remL ? yz : yd2, remL, base);
              }
            }
            remL = rem.length;
          } else if (cmp === 0) {
            k2++;
            rem = [0];
          }
          qd2[i++] = k2;
          if (cmp && rem[0]) {
            rem[remL++] = xd2[xi2] || 0;
          } else {
            rem = [xd2[xi2]];
            remL = 1;
          }
        } while ((xi2++ < xL || rem[0] !== void 0) && sd2--);
        more = rem[0] !== void 0;
      }
      if (!qd2[0]) qd2.shift();
    }
    if (logBase == 1) {
      q.e = e7;
      inexact = more;
    } else {
      for (i = 1, k2 = qd2[0]; k2 >= 10; k2 /= 10) i++;
      q.e = i + e7 * logBase - 1;
      finalise(q, dp ? pr2 + q.e + 1 : pr2, rm, more);
    }
    return q;
  };
}();
function finalise(x, sd2, rm, isTruncated) {
  var digits, i, j2, k2, rd2, roundUp, w2, xd2, xdi, Ctor = x.constructor;
  out: if (sd2 != null) {
    xd2 = x.d;
    if (!xd2) return x;
    for (digits = 1, k2 = xd2[0]; k2 >= 10; k2 /= 10) digits++;
    i = sd2 - digits;
    if (i < 0) {
      i += LOG_BASE;
      j2 = sd2;
      w2 = xd2[xdi = 0];
      rd2 = w2 / mathpow(10, digits - j2 - 1) % 10 | 0;
    } else {
      xdi = Math.ceil((i + 1) / LOG_BASE);
      k2 = xd2.length;
      if (xdi >= k2) {
        if (isTruncated) {
          for (; k2++ <= xdi; ) xd2.push(0);
          w2 = rd2 = 0;
          digits = 1;
          i %= LOG_BASE;
          j2 = i - LOG_BASE + 1;
        } else {
          break out;
        }
      } else {
        w2 = k2 = xd2[xdi];
        for (digits = 1; k2 >= 10; k2 /= 10) digits++;
        i %= LOG_BASE;
        j2 = i - LOG_BASE + digits;
        rd2 = j2 < 0 ? 0 : w2 / mathpow(10, digits - j2 - 1) % 10 | 0;
      }
    }
    isTruncated = isTruncated || sd2 < 0 || xd2[xdi + 1] !== void 0 || (j2 < 0 ? w2 : w2 % mathpow(10, digits - j2 - 1));
    roundUp = rm < 4 ? (rd2 || isTruncated) && (rm == 0 || rm == (x.s < 0 ? 3 : 2)) : rd2 > 5 || rd2 == 5 && (rm == 4 || isTruncated || rm == 6 && // Check whether the digit to the left of the rounding digit is odd.
    (i > 0 ? j2 > 0 ? w2 / mathpow(10, digits - j2) : 0 : xd2[xdi - 1]) % 10 & 1 || rm == (x.s < 0 ? 8 : 7));
    if (sd2 < 1 || !xd2[0]) {
      xd2.length = 0;
      if (roundUp) {
        sd2 -= x.e + 1;
        xd2[0] = mathpow(10, (LOG_BASE - sd2 % LOG_BASE) % LOG_BASE);
        x.e = -sd2 || 0;
      } else {
        xd2[0] = x.e = 0;
      }
      return x;
    }
    if (i == 0) {
      xd2.length = xdi;
      k2 = 1;
      xdi--;
    } else {
      xd2.length = xdi + 1;
      k2 = mathpow(10, LOG_BASE - i);
      xd2[xdi] = j2 > 0 ? (w2 / mathpow(10, digits - j2) % mathpow(10, j2) | 0) * k2 : 0;
    }
    if (roundUp) {
      for (; ; ) {
        if (xdi == 0) {
          for (i = 1, j2 = xd2[0]; j2 >= 10; j2 /= 10) i++;
          j2 = xd2[0] += k2;
          for (k2 = 1; j2 >= 10; j2 /= 10) k2++;
          if (i != k2) {
            x.e++;
            if (xd2[0] == BASE) xd2[0] = 1;
          }
          break;
        } else {
          xd2[xdi] += k2;
          if (xd2[xdi] != BASE) break;
          xd2[xdi--] = 0;
          k2 = 1;
        }
      }
    }
    for (i = xd2.length; xd2[--i] === 0; ) xd2.pop();
  }
  if (external) {
    if (x.e > Ctor.maxE) {
      x.d = null;
      x.e = NaN;
    } else if (x.e < Ctor.minE) {
      x.e = 0;
      x.d = [0];
    }
  }
  return x;
}
function finiteToString(x, isExp, sd2) {
  if (!x.isFinite()) return nonFiniteToString(x);
  var k2, e7 = x.e, str = digitsToString(x.d), len = str.length;
  if (isExp) {
    if (sd2 && (k2 = sd2 - len) > 0) {
      str = str.charAt(0) + "." + str.slice(1) + getZeroString(k2);
    } else if (len > 1) {
      str = str.charAt(0) + "." + str.slice(1);
    }
    str = str + (x.e < 0 ? "e" : "e+") + x.e;
  } else if (e7 < 0) {
    str = "0." + getZeroString(-e7 - 1) + str;
    if (sd2 && (k2 = sd2 - len) > 0) str += getZeroString(k2);
  } else if (e7 >= len) {
    str += getZeroString(e7 + 1 - len);
    if (sd2 && (k2 = sd2 - e7 - 1) > 0) str = str + "." + getZeroString(k2);
  } else {
    if ((k2 = e7 + 1) < len) str = str.slice(0, k2) + "." + str.slice(k2);
    if (sd2 && (k2 = sd2 - len) > 0) {
      if (e7 + 1 === len) str += ".";
      str += getZeroString(k2);
    }
  }
  return str;
}
function getBase10Exponent(digits, e7) {
  var w2 = digits[0];
  for (e7 *= LOG_BASE; w2 >= 10; w2 /= 10) e7++;
  return e7;
}
function getLn10(Ctor, sd2, pr2) {
  if (sd2 > LN10_PRECISION) {
    external = true;
    if (pr2) Ctor.precision = pr2;
    throw Error(precisionLimitExceeded);
  }
  return finalise(new Ctor(LN10), sd2, 1, true);
}
function getPi(Ctor, sd2, rm) {
  if (sd2 > PI_PRECISION) throw Error(precisionLimitExceeded);
  return finalise(new Ctor(PI), sd2, rm, true);
}
function getPrecision(digits) {
  var w2 = digits.length - 1, len = w2 * LOG_BASE + 1;
  w2 = digits[w2];
  if (w2) {
    for (; w2 % 10 == 0; w2 /= 10) len--;
    for (w2 = digits[0]; w2 >= 10; w2 /= 10) len++;
  }
  return len;
}
function getZeroString(k2) {
  var zs2 = "";
  for (; k2--; ) zs2 += "0";
  return zs2;
}
function intPow(Ctor, x, n, pr2) {
  var isTruncated, r = new Ctor(1), k2 = Math.ceil(pr2 / LOG_BASE + 4);
  external = false;
  for (; ; ) {
    if (n % 2) {
      r = r.times(x);
      if (truncate(r.d, k2)) isTruncated = true;
    }
    n = mathfloor(n / 2);
    if (n === 0) {
      n = r.d.length - 1;
      if (isTruncated && r.d[n] === 0) ++r.d[n];
      break;
    }
    x = x.times(x);
    truncate(x.d, k2);
  }
  external = true;
  return r;
}
function isOdd(n) {
  return n.d[n.d.length - 1] & 1;
}
function maxOrMin(Ctor, args, n) {
  var k2, y, x = new Ctor(args[0]), i = 0;
  for (; ++i < args.length; ) {
    y = new Ctor(args[i]);
    if (!y.s) {
      x = y;
      break;
    }
    k2 = x.cmp(y);
    if (k2 === n || k2 === 0 && x.s === n) {
      x = y;
    }
  }
  return x;
}
function naturalExponential(x, sd2) {
  var denominator, guard, j2, pow2, sum2, t, wpr, rep = 0, i = 0, k2 = 0, Ctor = x.constructor, rm = Ctor.rounding, pr2 = Ctor.precision;
  if (!x.d || !x.d[0] || x.e > 17) {
    return new Ctor(x.d ? !x.d[0] ? 1 : x.s < 0 ? 0 : 1 / 0 : x.s ? x.s < 0 ? 0 : x : 0 / 0);
  }
  if (sd2 == null) {
    external = false;
    wpr = pr2;
  } else {
    wpr = sd2;
  }
  t = new Ctor(0.03125);
  while (x.e > -2) {
    x = x.times(t);
    k2 += 5;
  }
  guard = Math.log(mathpow(2, k2)) / Math.LN10 * 2 + 5 | 0;
  wpr += guard;
  denominator = pow2 = sum2 = new Ctor(1);
  Ctor.precision = wpr;
  for (; ; ) {
    pow2 = finalise(pow2.times(x), wpr, 1);
    denominator = denominator.times(++i);
    t = sum2.plus(divide(pow2, denominator, wpr, 1));
    if (digitsToString(t.d).slice(0, wpr) === digitsToString(sum2.d).slice(0, wpr)) {
      j2 = k2;
      while (j2--) sum2 = finalise(sum2.times(sum2), wpr, 1);
      if (sd2 == null) {
        if (rep < 3 && checkRoundingDigits(sum2.d, wpr - guard, rm, rep)) {
          Ctor.precision = wpr += 10;
          denominator = pow2 = t = new Ctor(1);
          i = 0;
          rep++;
        } else {
          return finalise(sum2, Ctor.precision = pr2, rm, external = true);
        }
      } else {
        Ctor.precision = pr2;
        return sum2;
      }
    }
    sum2 = t;
  }
}
function naturalLogarithm(y, sd2) {
  var c, c0, denominator, e7, numerator, rep, sum2, t, wpr, x1, x2, n = 1, guard = 10, x = y, xd2 = x.d, Ctor = x.constructor, rm = Ctor.rounding, pr2 = Ctor.precision;
  if (x.s < 0 || !xd2 || !xd2[0] || !x.e && xd2[0] == 1 && xd2.length == 1) {
    return new Ctor(xd2 && !xd2[0] ? -1 / 0 : x.s != 1 ? NaN : xd2 ? 0 : x);
  }
  if (sd2 == null) {
    external = false;
    wpr = pr2;
  } else {
    wpr = sd2;
  }
  Ctor.precision = wpr += guard;
  c = digitsToString(xd2);
  c0 = c.charAt(0);
  if (Math.abs(e7 = x.e) < 15e14) {
    while (c0 < 7 && c0 != 1 || c0 == 1 && c.charAt(1) > 3) {
      x = x.times(y);
      c = digitsToString(x.d);
      c0 = c.charAt(0);
      n++;
    }
    e7 = x.e;
    if (c0 > 1) {
      x = new Ctor("0." + c);
      e7++;
    } else {
      x = new Ctor(c0 + "." + c.slice(1));
    }
  } else {
    t = getLn10(Ctor, wpr + 2, pr2).times(e7 + "");
    x = naturalLogarithm(new Ctor(c0 + "." + c.slice(1)), wpr - guard).plus(t);
    Ctor.precision = pr2;
    return sd2 == null ? finalise(x, pr2, rm, external = true) : x;
  }
  x1 = x;
  sum2 = numerator = x = divide(x.minus(1), x.plus(1), wpr, 1);
  x2 = finalise(x.times(x), wpr, 1);
  denominator = 3;
  for (; ; ) {
    numerator = finalise(numerator.times(x2), wpr, 1);
    t = sum2.plus(divide(numerator, new Ctor(denominator), wpr, 1));
    if (digitsToString(t.d).slice(0, wpr) === digitsToString(sum2.d).slice(0, wpr)) {
      sum2 = sum2.times(2);
      if (e7 !== 0) sum2 = sum2.plus(getLn10(Ctor, wpr + 2, pr2).times(e7 + ""));
      sum2 = divide(sum2, new Ctor(n), wpr, 1);
      if (sd2 == null) {
        if (checkRoundingDigits(sum2.d, wpr - guard, rm, rep)) {
          Ctor.precision = wpr += guard;
          t = numerator = x = divide(x1.minus(1), x1.plus(1), wpr, 1);
          x2 = finalise(x.times(x), wpr, 1);
          denominator = rep = 1;
        } else {
          return finalise(sum2, Ctor.precision = pr2, rm, external = true);
        }
      } else {
        Ctor.precision = pr2;
        return sum2;
      }
    }
    sum2 = t;
    denominator += 2;
  }
}
function nonFiniteToString(x) {
  return String(x.s * x.s / 0);
}
function parseDecimal(x, str) {
  var e7, i, len;
  if ((e7 = str.indexOf(".")) > -1) str = str.replace(".", "");
  if ((i = str.search(/e/i)) > 0) {
    if (e7 < 0) e7 = i;
    e7 += +str.slice(i + 1);
    str = str.substring(0, i);
  } else if (e7 < 0) {
    e7 = str.length;
  }
  for (i = 0; str.charCodeAt(i) === 48; i++) ;
  for (len = str.length; str.charCodeAt(len - 1) === 48; --len) ;
  str = str.slice(i, len);
  if (str) {
    len -= i;
    x.e = e7 = e7 - i - 1;
    x.d = [];
    i = (e7 + 1) % LOG_BASE;
    if (e7 < 0) i += LOG_BASE;
    if (i < len) {
      if (i) x.d.push(+str.slice(0, i));
      for (len -= LOG_BASE; i < len; ) x.d.push(+str.slice(i, i += LOG_BASE));
      str = str.slice(i);
      i = LOG_BASE - str.length;
    } else {
      i -= len;
    }
    for (; i--; ) str += "0";
    x.d.push(+str);
    if (external) {
      if (x.e > x.constructor.maxE) {
        x.d = null;
        x.e = NaN;
      } else if (x.e < x.constructor.minE) {
        x.e = 0;
        x.d = [0];
      }
    }
  } else {
    x.e = 0;
    x.d = [0];
  }
  return x;
}
function parseOther(x, str) {
  var base, Ctor, divisor, i, isFloat, len, p, xd2, xe2;
  if (str.indexOf("_") > -1) {
    str = str.replace(/(\d)_(?=\d)/g, "$1");
    if (isDecimal.test(str)) return parseDecimal(x, str);
  } else if (str === "Infinity" || str === "NaN") {
    if (!+str) x.s = NaN;
    x.e = NaN;
    x.d = null;
    return x;
  }
  if (isHex.test(str)) {
    base = 16;
    str = str.toLowerCase();
  } else if (isBinary.test(str)) {
    base = 2;
  } else if (isOctal.test(str)) {
    base = 8;
  } else {
    throw Error(invalidArgument + str);
  }
  i = str.search(/p/i);
  if (i > 0) {
    p = +str.slice(i + 1);
    str = str.substring(2, i);
  } else {
    str = str.slice(2);
  }
  i = str.indexOf(".");
  isFloat = i >= 0;
  Ctor = x.constructor;
  if (isFloat) {
    str = str.replace(".", "");
    len = str.length;
    i = len - i;
    divisor = intPow(Ctor, new Ctor(base), i, i * 2);
  }
  xd2 = convertBase(str, base, BASE);
  xe2 = xd2.length - 1;
  for (i = xe2; xd2[i] === 0; --i) xd2.pop();
  if (i < 0) return new Ctor(x.s * 0);
  x.e = getBase10Exponent(xd2, xe2);
  x.d = xd2;
  external = false;
  if (isFloat) x = divide(x, divisor, len * 4);
  if (p) x = x.times(Math.abs(p) < 54 ? mathpow(2, p) : Decimal.pow(2, p));
  external = true;
  return x;
}
function sine(Ctor, x) {
  var k2, len = x.d.length;
  if (len < 3) {
    return x.isZero() ? x : taylorSeries(Ctor, 2, x, x);
  }
  k2 = 1.4 * Math.sqrt(len);
  k2 = k2 > 16 ? 16 : k2 | 0;
  x = x.times(1 / tinyPow(5, k2));
  x = taylorSeries(Ctor, 2, x, x);
  var sin2_x, d5 = new Ctor(5), d16 = new Ctor(16), d20 = new Ctor(20);
  for (; k2--; ) {
    sin2_x = x.times(x);
    x = x.times(d5.plus(sin2_x.times(d16.times(sin2_x).minus(d20))));
  }
  return x;
}
function taylorSeries(Ctor, n, x, y, isHyperbolic) {
  var j2, t, u, x2, pr2 = Ctor.precision, k2 = Math.ceil(pr2 / LOG_BASE);
  external = false;
  x2 = x.times(x);
  u = new Ctor(y);
  for (; ; ) {
    t = divide(u.times(x2), new Ctor(n++ * n++), pr2, 1);
    u = isHyperbolic ? y.plus(t) : y.minus(t);
    y = divide(t.times(x2), new Ctor(n++ * n++), pr2, 1);
    t = u.plus(y);
    if (t.d[k2] !== void 0) {
      for (j2 = k2; t.d[j2] === u.d[j2] && j2--; ) ;
      if (j2 == -1) break;
    }
    j2 = u;
    u = y;
    y = t;
    t = j2;
  }
  external = true;
  t.d.length = k2 + 1;
  return t;
}
function tinyPow(b2, e7) {
  var n = b2;
  while (--e7) n *= b2;
  return n;
}
function toLessThanHalfPi(Ctor, x) {
  var t, isNeg = x.s < 0, pi2 = getPi(Ctor, Ctor.precision, 1), halfPi = pi2.times(0.5);
  x = x.abs();
  if (x.lte(halfPi)) {
    quadrant = isNeg ? 4 : 1;
    return x;
  }
  t = x.divToInt(pi2);
  if (t.isZero()) {
    quadrant = isNeg ? 3 : 2;
  } else {
    x = x.minus(t.times(pi2));
    if (x.lte(halfPi)) {
      quadrant = isOdd(t) ? isNeg ? 2 : 3 : isNeg ? 4 : 1;
      return x;
    }
    quadrant = isOdd(t) ? isNeg ? 1 : 4 : isNeg ? 3 : 2;
  }
  return x.minus(pi2).abs();
}
function toStringBinary(x, baseOut, sd2, rm) {
  var base, e7, i, k2, len, roundUp, str, xd2, y, Ctor = x.constructor, isExp = sd2 !== void 0;
  if (isExp) {
    checkInt32(sd2, 1, MAX_DIGITS);
    if (rm === void 0) rm = Ctor.rounding;
    else checkInt32(rm, 0, 8);
  } else {
    sd2 = Ctor.precision;
    rm = Ctor.rounding;
  }
  if (!x.isFinite()) {
    str = nonFiniteToString(x);
  } else {
    str = finiteToString(x);
    i = str.indexOf(".");
    if (isExp) {
      base = 2;
      if (baseOut == 16) {
        sd2 = sd2 * 4 - 3;
      } else if (baseOut == 8) {
        sd2 = sd2 * 3 - 2;
      }
    } else {
      base = baseOut;
    }
    if (i >= 0) {
      str = str.replace(".", "");
      y = new Ctor(1);
      y.e = str.length - i;
      y.d = convertBase(finiteToString(y), 10, base);
      y.e = y.d.length;
    }
    xd2 = convertBase(str, 10, base);
    e7 = len = xd2.length;
    for (; xd2[--len] == 0; ) xd2.pop();
    if (!xd2[0]) {
      str = isExp ? "0p+0" : "0";
    } else {
      if (i < 0) {
        e7--;
      } else {
        x = new Ctor(x);
        x.d = xd2;
        x.e = e7;
        x = divide(x, y, sd2, rm, 0, base);
        xd2 = x.d;
        e7 = x.e;
        roundUp = inexact;
      }
      i = xd2[sd2];
      k2 = base / 2;
      roundUp = roundUp || xd2[sd2 + 1] !== void 0;
      roundUp = rm < 4 ? (i !== void 0 || roundUp) && (rm === 0 || rm === (x.s < 0 ? 3 : 2)) : i > k2 || i === k2 && (rm === 4 || roundUp || rm === 6 && xd2[sd2 - 1] & 1 || rm === (x.s < 0 ? 8 : 7));
      xd2.length = sd2;
      if (roundUp) {
        for (; ++xd2[--sd2] > base - 1; ) {
          xd2[sd2] = 0;
          if (!sd2) {
            ++e7;
            xd2.unshift(1);
          }
        }
      }
      for (len = xd2.length; !xd2[len - 1]; --len) ;
      for (i = 0, str = ""; i < len; i++) str += NUMERALS.charAt(xd2[i]);
      if (isExp) {
        if (len > 1) {
          if (baseOut == 16 || baseOut == 8) {
            i = baseOut == 16 ? 4 : 3;
            for (--len; len % i; len++) str += "0";
            xd2 = convertBase(str, base, baseOut);
            for (len = xd2.length; !xd2[len - 1]; --len) ;
            for (i = 1, str = "1."; i < len; i++) str += NUMERALS.charAt(xd2[i]);
          } else {
            str = str.charAt(0) + "." + str.slice(1);
          }
        }
        str = str + (e7 < 0 ? "p" : "p+") + e7;
      } else if (e7 < 0) {
        for (; ++e7; ) str = "0" + str;
        str = "0." + str;
      } else {
        if (++e7 > len) for (e7 -= len; e7--; ) str += "0";
        else if (e7 < len) str = str.slice(0, e7) + "." + str.slice(e7);
      }
    }
    str = (baseOut == 16 ? "0x" : baseOut == 2 ? "0b" : baseOut == 8 ? "0o" : "") + str;
  }
  return x.s < 0 ? "-" + str : str;
}
function truncate(arr, len) {
  if (arr.length > len) {
    arr.length = len;
    return true;
  }
}
function abs(x) {
  return new this(x).abs();
}
function acos(x) {
  return new this(x).acos();
}
function acosh(x) {
  return new this(x).acosh();
}
function add(x, y) {
  return new this(x).plus(y);
}
function asin(x) {
  return new this(x).asin();
}
function asinh(x) {
  return new this(x).asinh();
}
function atan(x) {
  return new this(x).atan();
}
function atanh(x) {
  return new this(x).atanh();
}
function atan2(y, x) {
  y = new this(y);
  x = new this(x);
  var r, pr2 = this.precision, rm = this.rounding, wpr = pr2 + 4;
  if (!y.s || !x.s) {
    r = new this(NaN);
  } else if (!y.d && !x.d) {
    r = getPi(this, wpr, 1).times(x.s > 0 ? 0.25 : 0.75);
    r.s = y.s;
  } else if (!x.d || y.isZero()) {
    r = x.s < 0 ? getPi(this, pr2, rm) : new this(0);
    r.s = y.s;
  } else if (!y.d || x.isZero()) {
    r = getPi(this, wpr, 1).times(0.5);
    r.s = y.s;
  } else if (x.s < 0) {
    this.precision = wpr;
    this.rounding = 1;
    r = this.atan(divide(y, x, wpr, 1));
    x = getPi(this, wpr, 1);
    this.precision = pr2;
    this.rounding = rm;
    r = y.s < 0 ? r.minus(x) : r.plus(x);
  } else {
    r = this.atan(divide(y, x, wpr, 1));
  }
  return r;
}
function cbrt(x) {
  return new this(x).cbrt();
}
function ceil(x) {
  return finalise(x = new this(x), x.e + 1, 2);
}
function clamp(x, min2, max2) {
  return new this(x).clamp(min2, max2);
}
function config$1(obj) {
  if (!obj || typeof obj !== "object") throw Error(decimalError + "Object expected");
  var i, p, v2, useDefaults = obj.defaults === true, ps = [
    "precision",
    1,
    MAX_DIGITS,
    "rounding",
    0,
    8,
    "toExpNeg",
    -EXP_LIMIT,
    0,
    "toExpPos",
    0,
    EXP_LIMIT,
    "maxE",
    0,
    EXP_LIMIT,
    "minE",
    -EXP_LIMIT,
    0,
    "modulo",
    0,
    9
  ];
  for (i = 0; i < ps.length; i += 3) {
    if (p = ps[i], useDefaults) this[p] = DEFAULTS[p];
    if ((v2 = obj[p]) !== void 0) {
      if (mathfloor(v2) === v2 && v2 >= ps[i + 1] && v2 <= ps[i + 2]) this[p] = v2;
      else throw Error(invalidArgument + p + ": " + v2);
    }
  }
  if (p = "crypto", useDefaults) this[p] = DEFAULTS[p];
  if ((v2 = obj[p]) !== void 0) {
    if (v2 === true || v2 === false || v2 === 0 || v2 === 1) {
      if (v2) {
        if (typeof crypto != "undefined" && crypto && (crypto.getRandomValues || crypto.randomBytes)) {
          this[p] = true;
        } else {
          throw Error(cryptoUnavailable);
        }
      } else {
        this[p] = false;
      }
    } else {
      throw Error(invalidArgument + p + ": " + v2);
    }
  }
  return this;
}
function cos(x) {
  return new this(x).cos();
}
function cosh(x) {
  return new this(x).cosh();
}
function clone(obj) {
  var i, p, ps;
  function Decimal2(v2) {
    var e7, i2, t, x = this;
    if (!(x instanceof Decimal2)) return new Decimal2(v2);
    x.constructor = Decimal2;
    if (isDecimalInstance(v2)) {
      x.s = v2.s;
      if (external) {
        if (!v2.d || v2.e > Decimal2.maxE) {
          x.e = NaN;
          x.d = null;
        } else if (v2.e < Decimal2.minE) {
          x.e = 0;
          x.d = [0];
        } else {
          x.e = v2.e;
          x.d = v2.d.slice();
        }
      } else {
        x.e = v2.e;
        x.d = v2.d ? v2.d.slice() : v2.d;
      }
      return;
    }
    t = typeof v2;
    if (t === "number") {
      if (v2 === 0) {
        x.s = 1 / v2 < 0 ? -1 : 1;
        x.e = 0;
        x.d = [0];
        return;
      }
      if (v2 < 0) {
        v2 = -v2;
        x.s = -1;
      } else {
        x.s = 1;
      }
      if (v2 === ~~v2 && v2 < 1e7) {
        for (e7 = 0, i2 = v2; i2 >= 10; i2 /= 10) e7++;
        if (external) {
          if (e7 > Decimal2.maxE) {
            x.e = NaN;
            x.d = null;
          } else if (e7 < Decimal2.minE) {
            x.e = 0;
            x.d = [0];
          } else {
            x.e = e7;
            x.d = [v2];
          }
        } else {
          x.e = e7;
          x.d = [v2];
        }
        return;
      }
      if (v2 * 0 !== 0) {
        if (!v2) x.s = NaN;
        x.e = NaN;
        x.d = null;
        return;
      }
      return parseDecimal(x, v2.toString());
    }
    if (t === "string") {
      if ((i2 = v2.charCodeAt(0)) === 45) {
        v2 = v2.slice(1);
        x.s = -1;
      } else {
        if (i2 === 43) v2 = v2.slice(1);
        x.s = 1;
      }
      return isDecimal.test(v2) ? parseDecimal(x, v2) : parseOther(x, v2);
    }
    if (t === "bigint") {
      if (v2 < 0) {
        v2 = -v2;
        x.s = -1;
      } else {
        x.s = 1;
      }
      return parseDecimal(x, v2.toString());
    }
    throw Error(invalidArgument + v2);
  }
  Decimal2.prototype = P;
  Decimal2.ROUND_UP = 0;
  Decimal2.ROUND_DOWN = 1;
  Decimal2.ROUND_CEIL = 2;
  Decimal2.ROUND_FLOOR = 3;
  Decimal2.ROUND_HALF_UP = 4;
  Decimal2.ROUND_HALF_DOWN = 5;
  Decimal2.ROUND_HALF_EVEN = 6;
  Decimal2.ROUND_HALF_CEIL = 7;
  Decimal2.ROUND_HALF_FLOOR = 8;
  Decimal2.EUCLID = 9;
  Decimal2.config = Decimal2.set = config$1;
  Decimal2.clone = clone;
  Decimal2.isDecimal = isDecimalInstance;
  Decimal2.abs = abs;
  Decimal2.acos = acos;
  Decimal2.acosh = acosh;
  Decimal2.add = add;
  Decimal2.asin = asin;
  Decimal2.asinh = asinh;
  Decimal2.atan = atan;
  Decimal2.atanh = atanh;
  Decimal2.atan2 = atan2;
  Decimal2.cbrt = cbrt;
  Decimal2.ceil = ceil;
  Decimal2.clamp = clamp;
  Decimal2.cos = cos;
  Decimal2.cosh = cosh;
  Decimal2.div = div;
  Decimal2.exp = exp;
  Decimal2.floor = floor;
  Decimal2.hypot = hypot;
  Decimal2.ln = ln$1;
  Decimal2.log = log;
  Decimal2.log10 = log10;
  Decimal2.log2 = log2;
  Decimal2.max = max;
  Decimal2.min = min;
  Decimal2.mod = mod;
  Decimal2.mul = mul;
  Decimal2.pow = pow;
  Decimal2.random = random;
  Decimal2.round = round;
  Decimal2.sign = sign;
  Decimal2.sin = sin;
  Decimal2.sinh = sinh;
  Decimal2.sqrt = sqrt;
  Decimal2.sub = sub;
  Decimal2.sum = sum;
  Decimal2.tan = tan;
  Decimal2.tanh = tanh;
  Decimal2.trunc = trunc;
  if (obj === void 0) obj = {};
  if (obj) {
    if (obj.defaults !== true) {
      ps = ["precision", "rounding", "toExpNeg", "toExpPos", "maxE", "minE", "modulo", "crypto"];
      for (i = 0; i < ps.length; ) if (!obj.hasOwnProperty(p = ps[i++])) obj[p] = this[p];
    }
  }
  Decimal2.config(obj);
  return Decimal2;
}
function div(x, y) {
  return new this(x).div(y);
}
function exp(x) {
  return new this(x).exp();
}
function floor(x) {
  return finalise(x = new this(x), x.e + 1, 3);
}
function hypot() {
  var i, n, t = new this(0);
  external = false;
  for (i = 0; i < arguments.length; ) {
    n = new this(arguments[i++]);
    if (!n.d) {
      if (n.s) {
        external = true;
        return new this(1 / 0);
      }
      t = n;
    } else if (t.d) {
      t = t.plus(n.times(n));
    }
  }
  external = true;
  return t.sqrt();
}
function isDecimalInstance(obj) {
  return obj instanceof Decimal || obj && obj.toStringTag === tag || false;
}
function ln$1(x) {
  return new this(x).ln();
}
function log(x, y) {
  return new this(x).log(y);
}
function log2(x) {
  return new this(x).log(2);
}
function log10(x) {
  return new this(x).log(10);
}
function max() {
  return maxOrMin(this, arguments, -1);
}
function min() {
  return maxOrMin(this, arguments, 1);
}
function mod(x, y) {
  return new this(x).mod(y);
}
function mul(x, y) {
  return new this(x).mul(y);
}
function pow(x, y) {
  return new this(x).pow(y);
}
function random(sd2) {
  var d2, e7, k2, n, i = 0, r = new this(1), rd2 = [];
  if (sd2 === void 0) sd2 = this.precision;
  else checkInt32(sd2, 1, MAX_DIGITS);
  k2 = Math.ceil(sd2 / LOG_BASE);
  if (!this.crypto) {
    for (; i < k2; ) rd2[i++] = Math.random() * 1e7 | 0;
  } else if (crypto.getRandomValues) {
    d2 = crypto.getRandomValues(new Uint32Array(k2));
    for (; i < k2; ) {
      n = d2[i];
      if (n >= 429e7) {
        d2[i] = crypto.getRandomValues(new Uint32Array(1))[0];
      } else {
        rd2[i++] = n % 1e7;
      }
    }
  } else if (crypto.randomBytes) {
    d2 = crypto.randomBytes(k2 *= 4);
    for (; i < k2; ) {
      n = d2[i] + (d2[i + 1] << 8) + (d2[i + 2] << 16) + ((d2[i + 3] & 127) << 24);
      if (n >= 214e7) {
        crypto.randomBytes(4).copy(d2, i);
      } else {
        rd2.push(n % 1e7);
        i += 4;
      }
    }
    i = k2 / 4;
  } else {
    throw Error(cryptoUnavailable);
  }
  k2 = rd2[--i];
  sd2 %= LOG_BASE;
  if (k2 && sd2) {
    n = mathpow(10, LOG_BASE - sd2);
    rd2[i] = (k2 / n | 0) * n;
  }
  for (; rd2[i] === 0; i--) rd2.pop();
  if (i < 0) {
    e7 = 0;
    rd2 = [0];
  } else {
    e7 = -1;
    for (; rd2[0] === 0; e7 -= LOG_BASE) rd2.shift();
    for (k2 = 1, n = rd2[0]; n >= 10; n /= 10) k2++;
    if (k2 < LOG_BASE) e7 -= LOG_BASE - k2;
  }
  r.e = e7;
  r.d = rd2;
  return r;
}
function round(x) {
  return finalise(x = new this(x), x.e + 1, this.rounding);
}
function sign(x) {
  x = new this(x);
  return x.d ? x.d[0] ? x.s : 0 * x.s : x.s || NaN;
}
function sin(x) {
  return new this(x).sin();
}
function sinh(x) {
  return new this(x).sinh();
}
function sqrt(x) {
  return new this(x).sqrt();
}
function sub(x, y) {
  return new this(x).sub(y);
}
function sum() {
  var i = 0, args = arguments, x = new this(args[i]);
  external = false;
  for (; x.s && ++i < args.length; ) x = x.plus(args[i]);
  external = true;
  return finalise(x, this.precision, this.rounding);
}
function tan(x) {
  return new this(x).tan();
}
function tanh(x) {
  return new this(x).tanh();
}
function trunc(x) {
  return finalise(x = new this(x), x.e + 1, 1);
}
P[Symbol.for("nodejs.util.inspect.custom")] = P.toString;
P[Symbol.toStringTag] = "Decimal";
var Decimal = P.constructor = clone(DEFAULTS);
LN10 = new Decimal(LN10);
PI = new Decimal(PI);
var Sql = class _Sql {
  constructor(rawStrings, rawValues) {
    if (rawStrings.length - 1 !== rawValues.length) {
      if (rawStrings.length === 0) {
        throw new TypeError("Expected at least 1 string");
      }
      throw new TypeError(`Expected ${rawStrings.length} strings to have ${rawStrings.length - 1} values`);
    }
    const valuesLength = rawValues.reduce((len, value) => len + (value instanceof _Sql ? value.values.length : 1), 0);
    this.values = new Array(valuesLength);
    this.strings = new Array(valuesLength + 1);
    this.strings[0] = rawStrings[0];
    let i = 0, pos = 0;
    while (i < rawValues.length) {
      const child = rawValues[i++];
      const rawString = rawStrings[i];
      if (child instanceof _Sql) {
        this.strings[pos] += child.strings[0];
        let childIndex = 0;
        while (childIndex < child.values.length) {
          this.values[pos++] = child.values[childIndex++];
          this.strings[pos] = child.strings[childIndex];
        }
        this.strings[pos] += rawString;
      } else {
        this.values[pos++] = child;
        this.strings[pos] = rawString;
      }
    }
  }
  get sql() {
    const len = this.strings.length;
    let i = 1;
    let value = this.strings[0];
    while (i < len)
      value += `?${this.strings[i++]}`;
    return value;
  }
  get statement() {
    const len = this.strings.length;
    let i = 1;
    let value = this.strings[0];
    while (i < len)
      value += `:${i}${this.strings[i++]}`;
    return value;
  }
  get text() {
    const len = this.strings.length;
    let i = 1;
    let value = this.strings[0];
    while (i < len)
      value += `$${i}${this.strings[i++]}`;
    return value;
  }
  inspect() {
    return {
      sql: this.sql,
      statement: this.statement,
      text: this.text,
      values: this.values
    };
  }
};
function join(values, separator = ",", prefix = "", suffix = "") {
  if (values.length === 0) {
    throw new TypeError("Expected `join([])` to be called with an array of multiple elements, but got an empty array");
  }
  return new Sql([prefix, ...Array(values.length - 1).fill(separator), suffix], values);
}
function raw(value) {
  return new Sql([value], []);
}
var empty = raw("");
function sql(strings, ...values) {
  return new Sql(strings, values);
}
var El = Object.create;
var $t = Object.defineProperty;
var Tl = Object.getOwnPropertyDescriptor;
var Pl = Object.getOwnPropertyNames;
var Al = Object.getPrototypeOf, Sl = Object.prototype.hasOwnProperty;
var oi = (e9, t) => () => (e9 && (t = e9(e9 = 0)), t);
var L = (e9, t) => () => (t || e9((t = { exports: {} }).exports, t), t.exports), Ae = (e9, t) => {
  for (var r in t) $t(e9, r, { get: t[r], enumerable: true });
}, si = (e9, t, r, n) => {
  if (t && typeof t == "object" || typeof t == "function") for (let i of Pl(t)) !Sl.call(e9, i) && i !== r && $t(e9, i, { get: () => t[i], enumerable: !(n = Tl(t, i)) || n.enumerable });
  return e9;
};
var V = (e9, t, r) => (r = e9 != null ? El(Al(e9)) : {}, si(t || !e9 || !e9.__esModule ? $t(r, "default", { value: e9, enumerable: true }) : r, e9)), vl = (e9) => si($t({}, "__esModule", { value: true }), e9);
var Ei = L((Pm, Gl) => {
  Gl.exports = { name: "@prisma/engines-version", version: "7.2.0-4.0c8ef2ce45c83248ab3df073180d5eda9e8be7a3", main: "index.js", types: "index.d.ts", license: "Apache-2.0", author: "Tim Suchanek <suchanek@prisma.io>", prisma: { enginesVersion: "0c8ef2ce45c83248ab3df073180d5eda9e8be7a3" }, repository: { type: "git", url: "https://github.com/prisma/engines-wrapper.git", directory: "packages/engines-version" }, devDependencies: { "@types/node": "18.19.76", typescript: "4.9.5" }, files: ["index.js", "index.d.ts"], scripts: { build: "tsc -d" } };
});
var Ti = L((Vt) => {
  Object.defineProperty(Vt, "__esModule", { value: true });
  Vt.enginesVersion = void 0;
  Vt.enginesVersion = Ei().prisma.enginesVersion;
});
var Ai = L((Sm, Pi) => {
  Pi.exports = (e9) => {
    let t = e9.match(/^[ \t]*(?=\S)/gm);
    return t ? t.reduce((r, n) => Math.min(r, n.length), 1 / 0) : 0;
  };
});
var ki = L((Rm, Ri) => {
  Ri.exports = (e9, t = 1, r) => {
    if (r = { indent: " ", includeEmptyLines: false, ...r }, typeof e9 != "string") throw new TypeError(`Expected \`input\` to be a \`string\`, got \`${typeof e9}\``);
    if (typeof t != "number") throw new TypeError(`Expected \`count\` to be a \`number\`, got \`${typeof t}\``);
    if (typeof r.indent != "string") throw new TypeError(`Expected \`options.indent\` to be a \`string\`, got \`${typeof r.indent}\``);
    if (t === 0) return e9;
    let n = r.includeEmptyLines ? /^/gm : /^(?!\s*$)/gm;
    return e9.replace(n, r.indent.repeat(t));
  };
});
var Ii = L((Nm, jt) => {
  jt.exports = (e9 = {}) => {
    let t;
    if (e9.repoUrl) t = e9.repoUrl;
    else if (e9.user && e9.repo) t = `https://github.com/${e9.user}/${e9.repo}`;
    else throw new Error("You need to specify either the `repoUrl` option or both the `user` and `repo` options");
    let r = new URL(`${t}/issues/new`), n = ["body", "title", "labels", "template", "milestone", "assignee", "projects"];
    for (let i of n) {
      let o = e9[i];
      if (o !== void 0) {
        if (i === "labels" || i === "projects") {
          if (!Array.isArray(o)) throw new TypeError(`The \`${i}\` option should be an array`);
          o = o.join(",");
        }
        r.searchParams.set(i, o);
      }
    }
    return r.toString();
  };
  jt.exports.default = jt.exports;
});
var en = L((Cf, qi) => {
  qi.exports = /* @__PURE__ */ function() {
    function e9(t, r, n, i, o) {
      return t < r || n < r ? t > n ? n + 1 : t + 1 : i === o ? r : r + 1;
    }
    return function(t, r) {
      if (t === r) return 0;
      if (t.length > r.length) {
        var n = t;
        t = r, r = n;
      }
      for (var i = t.length, o = r.length; i > 0 && t.charCodeAt(i - 1) === r.charCodeAt(o - 1); ) i--, o--;
      for (var s = 0; s < i && t.charCodeAt(s) === r.charCodeAt(s); ) s++;
      if (i -= s, o -= s, i === 0 || o < 3) return o;
      var a = 0, l, c, u, p, y, h, g, E, C, re2, R, P2, q = [];
      for (l = 0; l < i; l++) q.push(l + 1), q.push(t.charCodeAt(s + l));
      for (var Pe = q.length - 1; a < o - 3; ) for (C = r.charCodeAt(s + (c = a)), re2 = r.charCodeAt(s + (u = a + 1)), R = r.charCodeAt(s + (p = a + 2)), P2 = r.charCodeAt(s + (y = a + 3)), h = a += 4, l = 0; l < Pe; l += 2) g = q[l], E = q[l + 1], c = e9(g, c, u, C, E), u = e9(c, u, p, re2, E), p = e9(u, p, y, R, E), h = e9(p, y, h, P2, E), q[l] = h, y = p, p = u, u = c, c = g;
      for (; a < o; ) for (C = r.charCodeAt(s + (c = a)), h = ++a, l = 0; l < Pe; l += 2) g = q[l], q[l] = h = e9(g, c, h, C, q[l + 1]), c = g;
      return h;
    };
  }();
});
var Qi = oi(() => {
});
var Hi = oi(() => {
});
var Tn = L((he) => {
  Object.defineProperty(he, "__esModule", { value: true });
  he.anumber = En;
  he.abytes = ss;
  he.ahash = Ju;
  he.aexists = Wu;
  he.aoutput = Gu;
  function En(e9) {
    if (!Number.isSafeInteger(e9) || e9 < 0) throw new Error("positive integer expected, got " + e9);
  }
  function Hu(e9) {
    return e9 instanceof Uint8Array || ArrayBuffer.isView(e9) && e9.constructor.name === "Uint8Array";
  }
  function ss(e9, ...t) {
    if (!Hu(e9)) throw new Error("Uint8Array expected");
    if (t.length > 0 && !t.includes(e9.length)) throw new Error("Uint8Array expected of length " + t + ", got length=" + e9.length);
  }
  function Ju(e9) {
    if (typeof e9 != "function" || typeof e9.create != "function") throw new Error("Hash should be wrapped by utils.wrapConstructor");
    En(e9.outputLen), En(e9.blockLen);
  }
  function Wu(e9, t = true) {
    if (e9.destroyed) throw new Error("Hash instance has been destroyed");
    if (t && e9.finished) throw new Error("Hash#digest() has already been called");
  }
  function Gu(e9, t) {
    ss(e9);
    let r = t.outputLen;
    if (e9.length < r) throw new Error("digestInto() expects output buffer of length at least " + r);
  }
});
var Rs = L((m) => {
  Object.defineProperty(m, "__esModule", { value: true });
  m.add5L = m.add5H = m.add4H = m.add4L = m.add3H = m.add3L = m.rotlBL = m.rotlBH = m.rotlSL = m.rotlSH = m.rotr32L = m.rotr32H = m.rotrBL = m.rotrBH = m.rotrSL = m.rotrSH = m.shrSL = m.shrSH = m.toBig = void 0;
  m.fromBig = An;
  m.split = as;
  m.add = Es;
  var yr = BigInt(2 ** 32 - 1), Pn = BigInt(32);
  function An(e9, t = false) {
    return t ? { h: Number(e9 & yr), l: Number(e9 >> Pn & yr) } : { h: Number(e9 >> Pn & yr) | 0, l: Number(e9 & yr) | 0 };
  }
  function as(e9, t = false) {
    let r = new Uint32Array(e9.length), n = new Uint32Array(e9.length);
    for (let i = 0; i < e9.length; i++) {
      let { h: o, l: s } = An(e9[i], t);
      [r[i], n[i]] = [o, s];
    }
    return [r, n];
  }
  var ls = (e9, t) => BigInt(e9 >>> 0) << Pn | BigInt(t >>> 0);
  m.toBig = ls;
  var cs = (e9, t, r) => e9 >>> r;
  m.shrSH = cs;
  var us = (e9, t, r) => e9 << 32 - r | t >>> r;
  m.shrSL = us;
  var ps = (e9, t, r) => e9 >>> r | t << 32 - r;
  m.rotrSH = ps;
  var ds = (e9, t, r) => e9 << 32 - r | t >>> r;
  m.rotrSL = ds;
  var ms = (e9, t, r) => e9 << 64 - r | t >>> r - 32;
  m.rotrBH = ms;
  var fs2 = (e9, t, r) => e9 >>> r - 32 | t << 64 - r;
  m.rotrBL = fs2;
  var gs = (e9, t) => t;
  m.rotr32H = gs;
  var ys = (e9, t) => e9;
  m.rotr32L = ys;
  var hs = (e9, t, r) => e9 << r | t >>> 32 - r;
  m.rotlSH = hs;
  var ws = (e9, t, r) => t << r | e9 >>> 32 - r;
  m.rotlSL = ws;
  var xs = (e9, t, r) => t << r - 32 | e9 >>> 64 - r;
  m.rotlBH = xs;
  var bs = (e9, t, r) => e9 << r - 32 | t >>> 64 - r;
  m.rotlBL = bs;
  function Es(e9, t, r, n) {
    let i = (t >>> 0) + (n >>> 0);
    return { h: e9 + r + (i / 2 ** 32 | 0) | 0, l: i | 0 };
  }
  var Ts = (e9, t, r) => (e9 >>> 0) + (t >>> 0) + (r >>> 0);
  m.add3L = Ts;
  var Ps = (e9, t, r, n) => t + r + n + (e9 / 2 ** 32 | 0) | 0;
  m.add3H = Ps;
  var As = (e9, t, r, n) => (e9 >>> 0) + (t >>> 0) + (r >>> 0) + (n >>> 0);
  m.add4L = As;
  var Ss = (e9, t, r, n, i) => t + r + n + i + (e9 / 2 ** 32 | 0) | 0;
  m.add4H = Ss;
  var vs = (e9, t, r, n, i) => (e9 >>> 0) + (t >>> 0) + (r >>> 0) + (n >>> 0) + (i >>> 0);
  m.add5L = vs;
  var Cs = (e9, t, r, n, i, o) => t + r + n + i + o + (e9 / 2 ** 32 | 0) | 0;
  m.add5H = Cs;
  var Ku = { fromBig: An, split: as, toBig: ls, shrSH: cs, shrSL: us, rotrSH: ps, rotrSL: ds, rotrBH: ms, rotrBL: fs2, rotr32H: gs, rotr32L: ys, rotlSH: hs, rotlSL: ws, rotlBH: xs, rotlBL: bs, add: Es, add3L: Ts, add3H: Ps, add4L: As, add4H: Ss, add5H: Cs, add5L: vs };
  m.default = Ku;
});
var ks = L((hr) => {
  Object.defineProperty(hr, "__esModule", { value: true });
  hr.crypto = void 0;
  var ce = require$$0$1;
  hr.crypto = ce && typeof ce == "object" && "webcrypto" in ce ? ce.webcrypto : ce && typeof ce == "object" && "randomBytes" in ce ? ce : void 0;
});
var Fs = L((x) => {
  Object.defineProperty(x, "__esModule", { value: true });
  x.Hash = x.nextTick = x.byteSwapIfBE = x.isLE = void 0;
  x.isBytes = zu;
  x.u8 = Zu;
  x.u32 = Yu;
  x.createView = Xu;
  x.rotr = ep;
  x.rotl = tp;
  x.byteSwap = Cn;
  x.byteSwap32 = rp;
  x.bytesToHex = ip;
  x.hexToBytes = op;
  x.asyncLoop = ap;
  x.utf8ToBytes = Is;
  x.toBytes = wr;
  x.concatBytes = lp;
  x.checkOpts = cp;
  x.wrapConstructor = up;
  x.wrapConstructorWithOpts = pp;
  x.wrapXOFConstructorWithOpts = dp;
  x.randomBytes = mp;
  var Ue = ks(), vn = Tn();
  function zu(e9) {
    return e9 instanceof Uint8Array || ArrayBuffer.isView(e9) && e9.constructor.name === "Uint8Array";
  }
  function Zu(e9) {
    return new Uint8Array(e9.buffer, e9.byteOffset, e9.byteLength);
  }
  function Yu(e9) {
    return new Uint32Array(e9.buffer, e9.byteOffset, Math.floor(e9.byteLength / 4));
  }
  function Xu(e9) {
    return new DataView(e9.buffer, e9.byteOffset, e9.byteLength);
  }
  function ep(e9, t) {
    return e9 << 32 - t | e9 >>> t;
  }
  function tp(e9, t) {
    return e9 << t | e9 >>> 32 - t >>> 0;
  }
  x.isLE = new Uint8Array(new Uint32Array([287454020]).buffer)[0] === 68;
  function Cn(e9) {
    return e9 << 24 & 4278190080 | e9 << 8 & 16711680 | e9 >>> 8 & 65280 | e9 >>> 24 & 255;
  }
  x.byteSwapIfBE = x.isLE ? (e9) => e9 : (e9) => Cn(e9);
  function rp(e9) {
    for (let t = 0; t < e9.length; t++) e9[t] = Cn(e9[t]);
  }
  var np = Array.from({ length: 256 }, (e9, t) => t.toString(16).padStart(2, "0"));
  function ip(e9) {
    (0, vn.abytes)(e9);
    let t = "";
    for (let r = 0; r < e9.length; r++) t += np[e9[r]];
    return t;
  }
  var ee = { _0: 48, _9: 57, A: 65, F: 70, a: 97, f: 102 };
  function Os(e9) {
    if (e9 >= ee._0 && e9 <= ee._9) return e9 - ee._0;
    if (e9 >= ee.A && e9 <= ee.F) return e9 - (ee.A - 10);
    if (e9 >= ee.a && e9 <= ee.f) return e9 - (ee.a - 10);
  }
  function op(e9) {
    if (typeof e9 != "string") throw new Error("hex string expected, got " + typeof e9);
    let t = e9.length, r = t / 2;
    if (t % 2) throw new Error("hex string expected, got unpadded hex of length " + t);
    let n = new Uint8Array(r);
    for (let i = 0, o = 0; i < r; i++, o += 2) {
      let s = Os(e9.charCodeAt(o)), a = Os(e9.charCodeAt(o + 1));
      if (s === void 0 || a === void 0) {
        let l = e9[o] + e9[o + 1];
        throw new Error('hex string expected, got non-hex character "' + l + '" at index ' + o);
      }
      n[i] = s * 16 + a;
    }
    return n;
  }
  var sp = async () => {
  };
  x.nextTick = sp;
  async function ap(e9, t, r) {
    let n = Date.now();
    for (let i = 0; i < e9; i++) {
      r(i);
      let o = Date.now() - n;
      o >= 0 && o < t || (await (0, x.nextTick)(), n += o);
    }
  }
  function Is(e9) {
    if (typeof e9 != "string") throw new Error("utf8ToBytes expected string, got " + typeof e9);
    return new Uint8Array(new TextEncoder().encode(e9));
  }
  function wr(e9) {
    return typeof e9 == "string" && (e9 = Is(e9)), (0, vn.abytes)(e9), e9;
  }
  function lp(...e9) {
    let t = 0;
    for (let n = 0; n < e9.length; n++) {
      let i = e9[n];
      (0, vn.abytes)(i), t += i.length;
    }
    let r = new Uint8Array(t);
    for (let n = 0, i = 0; n < e9.length; n++) {
      let o = e9[n];
      r.set(o, i), i += o.length;
    }
    return r;
  }
  var Sn = class {
    clone() {
      return this._cloneInto();
    }
  };
  x.Hash = Sn;
  function cp(e9, t) {
    if (t !== void 0 && {}.toString.call(t) !== "[object Object]") throw new Error("Options should be object or undefined");
    return Object.assign(e9, t);
  }
  function up(e9) {
    let t = (n) => e9().update(wr(n)).digest(), r = e9();
    return t.outputLen = r.outputLen, t.blockLen = r.blockLen, t.create = () => e9(), t;
  }
  function pp(e9) {
    let t = (n, i) => e9(i).update(wr(n)).digest(), r = e9({});
    return t.outputLen = r.outputLen, t.blockLen = r.blockLen, t.create = (n) => e9(n), t;
  }
  function dp(e9) {
    let t = (n, i) => e9(i).update(wr(n)).digest(), r = e9({});
    return t.outputLen = r.outputLen, t.blockLen = r.blockLen, t.create = (n) => e9(n), t;
  }
  function mp(e9 = 32) {
    if (Ue.crypto && typeof Ue.crypto.getRandomValues == "function") return Ue.crypto.getRandomValues(new Uint8Array(e9));
    if (Ue.crypto && typeof Ue.crypto.randomBytes == "function") return Ue.crypto.randomBytes(e9);
    throw new Error("crypto.getRandomValues must be defined");
  }
});
var Vs = L((S) => {
  Object.defineProperty(S, "__esModule", { value: true });
  S.shake256 = S.shake128 = S.keccak_512 = S.keccak_384 = S.keccak_256 = S.keccak_224 = S.sha3_512 = S.sha3_384 = S.sha3_256 = S.sha3_224 = S.Keccak = void 0;
  S.keccakP = $s;
  var je = Tn(), Pt = Rs(), te = Fs(), Ns = [], _s2 = [], Ls = [], fp = BigInt(0), Tt = BigInt(1), gp = BigInt(2), yp = BigInt(7), hp = BigInt(256), wp = BigInt(113);
  for (let e9 = 0, t = Tt, r = 1, n = 0; e9 < 24; e9++) {
    [r, n] = [n, (2 * r + 3 * n) % 5], Ns.push(2 * (5 * n + r)), _s2.push((e9 + 1) * (e9 + 2) / 2 % 64);
    let i = fp;
    for (let o = 0; o < 7; o++) t = (t << Tt ^ (t >> yp) * wp) % hp, t & gp && (i ^= Tt << (Tt << BigInt(o)) - Tt);
    Ls.push(i);
  }
  var [xp, bp] = (0, Pt.split)(Ls, true), Ms = (e9, t, r) => r > 32 ? (0, Pt.rotlBH)(e9, t, r) : (0, Pt.rotlSH)(e9, t, r), Ds = (e9, t, r) => r > 32 ? (0, Pt.rotlBL)(e9, t, r) : (0, Pt.rotlSL)(e9, t, r);
  function $s(e9, t = 24) {
    let r = new Uint32Array(10);
    for (let n = 24 - t; n < 24; n++) {
      for (let s = 0; s < 10; s++) r[s] = e9[s] ^ e9[s + 10] ^ e9[s + 20] ^ e9[s + 30] ^ e9[s + 40];
      for (let s = 0; s < 10; s += 2) {
        let a = (s + 8) % 10, l = (s + 2) % 10, c = r[l], u = r[l + 1], p = Ms(c, u, 1) ^ r[a], y = Ds(c, u, 1) ^ r[a + 1];
        for (let h = 0; h < 50; h += 10) e9[s + h] ^= p, e9[s + h + 1] ^= y;
      }
      let i = e9[2], o = e9[3];
      for (let s = 0; s < 24; s++) {
        let a = _s2[s], l = Ms(i, o, a), c = Ds(i, o, a), u = Ns[s];
        i = e9[u], o = e9[u + 1], e9[u] = l, e9[u + 1] = c;
      }
      for (let s = 0; s < 50; s += 10) {
        for (let a = 0; a < 10; a++) r[a] = e9[s + a];
        for (let a = 0; a < 10; a++) e9[s + a] ^= ~r[(a + 2) % 10] & r[(a + 4) % 10];
      }
      e9[0] ^= xp[n], e9[1] ^= bp[n];
    }
    r.fill(0);
  }
  var At = class e9 extends te.Hash {
    constructor(t, r, n, i = false, o = 24) {
      if (super(), this.blockLen = t, this.suffix = r, this.outputLen = n, this.enableXOF = i, this.rounds = o, this.pos = 0, this.posOut = 0, this.finished = false, this.destroyed = false, (0, je.anumber)(n), 0 >= this.blockLen || this.blockLen >= 200) throw new Error("Sha3 supports only keccak-f1600 function");
      this.state = new Uint8Array(200), this.state32 = (0, te.u32)(this.state);
    }
    keccak() {
      te.isLE || (0, te.byteSwap32)(this.state32), $s(this.state32, this.rounds), te.isLE || (0, te.byteSwap32)(this.state32), this.posOut = 0, this.pos = 0;
    }
    update(t) {
      (0, je.aexists)(this);
      let { blockLen: r, state: n } = this;
      t = (0, te.toBytes)(t);
      let i = t.length;
      for (let o = 0; o < i; ) {
        let s = Math.min(r - this.pos, i - o);
        for (let a = 0; a < s; a++) n[this.pos++] ^= t[o++];
        this.pos === r && this.keccak();
      }
      return this;
    }
    finish() {
      if (this.finished) return;
      this.finished = true;
      let { state: t, suffix: r, pos: n, blockLen: i } = this;
      t[n] ^= r, (r & 128) !== 0 && n === i - 1 && this.keccak(), t[i - 1] ^= 128, this.keccak();
    }
    writeInto(t) {
      (0, je.aexists)(this, false), (0, je.abytes)(t), this.finish();
      let r = this.state, { blockLen: n } = this;
      for (let i = 0, o = t.length; i < o; ) {
        this.posOut >= n && this.keccak();
        let s = Math.min(n - this.posOut, o - i);
        t.set(r.subarray(this.posOut, this.posOut + s), i), this.posOut += s, i += s;
      }
      return t;
    }
    xofInto(t) {
      if (!this.enableXOF) throw new Error("XOF is not possible for this instance");
      return this.writeInto(t);
    }
    xof(t) {
      return (0, je.anumber)(t), this.xofInto(new Uint8Array(t));
    }
    digestInto(t) {
      if ((0, je.aoutput)(t, this), this.finished) throw new Error("digest() was already called");
      return this.writeInto(t), this.destroy(), t;
    }
    digest() {
      return this.digestInto(new Uint8Array(this.outputLen));
    }
    destroy() {
      this.destroyed = true, this.state.fill(0);
    }
    _cloneInto(t) {
      let { blockLen: r, suffix: n, outputLen: i, rounds: o, enableXOF: s } = this;
      return t || (t = new e9(r, n, i, s, o)), t.state32.set(this.state32), t.pos = this.pos, t.posOut = this.posOut, t.finished = this.finished, t.rounds = o, t.suffix = n, t.outputLen = i, t.enableXOF = s, t.destroyed = this.destroyed, t;
    }
  };
  S.Keccak = At;
  var ue = (e9, t, r) => (0, te.wrapConstructor)(() => new At(t, e9, r));
  S.sha3_224 = ue(6, 144, 224 / 8);
  S.sha3_256 = ue(6, 136, 256 / 8);
  S.sha3_384 = ue(6, 104, 384 / 8);
  S.sha3_512 = ue(6, 72, 512 / 8);
  S.keccak_224 = ue(1, 144, 224 / 8);
  S.keccak_256 = ue(1, 136, 256 / 8);
  S.keccak_384 = ue(1, 104, 384 / 8);
  S.keccak_512 = ue(1, 72, 512 / 8);
  var qs = (e9, t, r) => (0, te.wrapXOFConstructorWithOpts)((n = {}) => new At(t, e9, n.dkLen === void 0 ? r : n.dkLen, true));
  S.shake128 = qs(31, 168, 128 / 8);
  S.shake256 = qs(31, 136, 256 / 8);
});
var Gs = L((dx, pe) => {
  var { sha3_512: Ep } = Vs(), js = 24, St = 32, Rn = (e9 = 4, t = Math.random) => {
    let r = "";
    for (; r.length < e9; ) r = r + Math.floor(t() * 36).toString(36);
    return r;
  };
  function Bs(e9) {
    let t = 8n, r = 0n;
    for (let n of e9.values()) {
      let i = BigInt(n);
      r = (r << t) + i;
    }
    return r;
  }
  var Qs = (e9 = "") => Bs(Ep(e9)).toString(36).slice(1), Us = Array.from({ length: 26 }, (e9, t) => String.fromCharCode(t + 97)), Tp = (e9) => Us[Math.floor(e9() * Us.length)], Hs = ({ globalObj: e9 = typeof commonjsGlobal < "u" ? commonjsGlobal : typeof window < "u" ? window : {}, random: t = Math.random } = {}) => {
    let r = Object.keys(e9).toString(), n = r.length ? r + Rn(St, t) : Rn(St, t);
    return Qs(n).substring(0, St);
  }, Js = (e9) => () => e9++, Pp = 476782367, Ws = ({ random: e9 = Math.random, counter: t = Js(Math.floor(e9() * Pp)), length: r = js, fingerprint: n = Hs({ random: e9 }) } = {}) => function() {
    let o = Tp(e9), s = Date.now().toString(36), a = t().toString(36), l = Rn(r, e9), c = `${s + l + a + n}`;
    return `${o + Qs(c).substring(1, r)}`;
  }, Ap = Ws(), Sp = (e9, { minLength: t = 2, maxLength: r = St } = {}) => {
    let n = e9.length, i = /^[0-9a-z]+$/;
    try {
      if (typeof e9 == "string" && n >= t && n <= r && i.test(e9)) return true;
    } finally {
    }
    return false;
  };
  pe.exports.getConstants = () => ({ defaultLength: js, bigLength: St });
  pe.exports.init = Ws;
  pe.exports.createId = Ap;
  pe.exports.bufToBigInt = Bs;
  pe.exports.createCounter = Js;
  pe.exports.createFingerprint = Hs;
  pe.exports.isCuid = Sp;
});
var Ks = L((mx, vt) => {
  var { createId: vp, init: Cp, getConstants: Rp, isCuid: kp } = Gs();
  vt.exports.createId = vp;
  vt.exports.init = Cp;
  vt.exports.getConstants = Rp;
  vt.exports.isCuid = kp;
});
var Jd = {};
Ae(Jd, { AnyNull: () => D.AnyNull, DMMF: () => lt, DbNull: () => D.DbNull, Debug: () => M, Decimal: () => hl.Decimal, Extensions: () => Ur, JsonNull: () => D.JsonNull, NullTypes: () => D.NullTypes, ObjectEnumValue: () => D.ObjectEnumValue, PrismaClientInitializationError: () => w.PrismaClientInitializationError, PrismaClientKnownRequestError: () => w.PrismaClientKnownRequestError, PrismaClientRustPanicError: () => w.PrismaClientRustPanicError, PrismaClientUnknownRequestError: () => w.PrismaClientUnknownRequestError, PrismaClientValidationError: () => w.PrismaClientValidationError, Public: () => jr, Sql: () => Z.Sql, createParam: () => co, defineDmmfProperty: () => go, deserializeJsonResponse: () => le, deserializeRawResult: () => $r, dmmfToRuntimeDataModel: () => pi, empty: () => Z.empty, getPrismaClient: () => fl, getRuntime: () => yl, isAnyNull: () => D.isAnyNull, isDbNull: () => D.isDbNull, isJsonNull: () => D.isJsonNull, join: () => Z.join, makeStrictEnum: () => gl, makeTypedQueryFactory: () => yo, raw: () => Z.raw, serializeJsonQuery: () => or, skip: () => ir, sqltag: () => Z.sql, warnOnce: () => Xr });
var client = vl(Jd);
var Ur = {};
Ae(Ur, { defineExtension: () => ai, getExtensionContext: () => li });
function ai(e9) {
  return typeof e9 == "function" ? e9 : (t) => t.$extends(e9);
}
function li(e9) {
  return e9;
}
var jr = {};
Ae(jr, { validator: () => ci });
function ci(...e9) {
  return (t) => t;
}
var J = class {
  constructor() {
    __publicField(this, "_map", /* @__PURE__ */ new Map());
  }
  get(t) {
    var _a4;
    return (_a4 = this._map.get(t)) == null ? void 0 : _a4.value;
  }
  set(t, r) {
    this._map.set(t, { value: r });
  }
  getOrCreate(t, r) {
    let n = this._map.get(t);
    if (n) return n.value;
    let i = r();
    return this.set(t, i), i;
  }
};
function ie(e9) {
  return e9.substring(0, 1).toLowerCase() + e9.substring(1);
}
function ui(e9, t) {
  let r = {};
  for (let n of e9) {
    let i = n[t];
    r[i] = n;
  }
  return r;
}
function ze(e9) {
  let t;
  return { get() {
    return t || (t = { value: e9() }), t.value;
  } };
}
function pi(e9) {
  return { models: Br(e9.models), enums: Br(e9.enums), types: Br(e9.types) };
}
function Br(e9) {
  let t = {};
  for (let { name: r, ...n } of e9) t[r] = n;
  return t;
}
var se = dist;
var qt = {};
Ae(qt, { $: () => yi, bgBlack: () => _l, bgBlue: () => Vl, bgCyan: () => jl, bgGreen: () => $l, bgMagenta: () => Ul, bgRed: () => Ll, bgWhite: () => Bl, bgYellow: () => ql, black: () => Fl, blue: () => me, bold: () => j, cyan: () => Y, dim: () => Ze, gray: () => tt, green: () => Xe, grey: () => Nl, hidden: () => Ol, inverse: () => kl, italic: () => Rl, magenta: () => Ml, red: () => de, reset: () => Cl, strikethrough: () => Il, underline: () => Ye, white: () => Dl, yellow: () => et });
var Qr, di, mi, fi, gi = true;
typeof process < "u" && ({ FORCE_COLOR: Qr, NODE_DISABLE_COLORS: di, NO_COLOR: mi, TERM: fi } = process.env || {}, gi = process.stdout && process.stdout.isTTY);
var yi = { enabled: !di && mi == null && fi !== "dumb" && (Qr != null && Qr !== "0" || gi) };
function T(e9, t) {
  let r = new RegExp(`\\x1b\\[${t}m`, "g"), n = `\x1B[${e9}m`, i = `\x1B[${t}m`;
  return function(o) {
    return !yi.enabled || o == null ? o : n + (~("" + o).indexOf(i) ? o.replace(r, i + n) : o) + i;
  };
}
var Cl = T(0, 0), j = T(1, 22), Ze = T(2, 22), Rl = T(3, 23), Ye = T(4, 24), kl = T(7, 27), Ol = T(8, 28), Il = T(9, 29), Fl = T(30, 39), de = T(31, 39), Xe = T(32, 39), et = T(33, 39), me = T(34, 39), Ml = T(35, 39), Y = T(36, 39), Dl = T(37, 39), tt = T(90, 39), Nl = T(90, 39), _l = T(40, 49), Ll = T(41, 49), $l = T(42, 49), ql = T(43, 49), Vl = T(44, 49), Ul = T(45, 49), jl = T(46, 49), Bl = T(47, 49);
var Ql = 100, hi = ["green", "yellow", "blue", "magenta", "cyan", "red"], rt = [], wi = Date.now(), Hl = 0, Hr = typeof process < "u" ? process.env : {};
globalThis.DEBUG ?? (globalThis.DEBUG = Hr.DEBUG ?? "");
globalThis.DEBUG_COLORS ?? (globalThis.DEBUG_COLORS = Hr.DEBUG_COLORS ? Hr.DEBUG_COLORS === "true" : true);
var nt = { enable(e9) {
  typeof e9 == "string" && (globalThis.DEBUG = e9);
}, disable() {
  let e9 = globalThis.DEBUG;
  return globalThis.DEBUG = "", e9;
}, enabled(e9) {
  let t = globalThis.DEBUG.split(",").map((i) => i.replace(/[.+?^${}()|[\]\\]/g, "\\$&")), r = t.some((i) => i === "" || i[0] === "-" ? false : e9.match(RegExp(i.split("*").join(".*") + "$"))), n = t.some((i) => i === "" || i[0] !== "-" ? false : e9.match(RegExp(i.slice(1).split("*").join(".*") + "$")));
  return r && !n;
}, log: (...e9) => {
  let [t, r, ...n] = e9;
  (console.warn ?? console.log)(`${t} ${r}`, ...n);
}, formatters: {} };
function Jl(e9) {
  let t = { color: hi[Hl++ % hi.length], enabled: nt.enabled(e9), namespace: e9, log: nt.log, extend: () => {
  } }, r = (...n) => {
    let { enabled: i, namespace: o, color: s, log: a } = t;
    if (n.length !== 0 && rt.push([o, ...n]), rt.length > Ql && rt.shift(), nt.enabled(o) || i) {
      let l = n.map((u) => typeof u == "string" ? u : Wl(u)), c = `+${Date.now() - wi}ms`;
      wi = Date.now(), globalThis.DEBUG_COLORS ? a(qt[s](j(o)), ...l, qt[s](c)) : a(o, ...l, c);
    }
  };
  return new Proxy(r, { get: (n, i) => t[i], set: (n, i, o) => t[i] = o });
}
var M = new Proxy(Jl, { get: (e9, t) => nt[t], set: (e9, t, r) => nt[t] = r });
function Wl(e9, t = 2) {
  let r = /* @__PURE__ */ new Set();
  return JSON.stringify(e9, (n, i) => {
    if (typeof i == "object" && i !== null) {
      if (r.has(i)) return "[Circular *]";
      r.add(i);
    } else if (typeof i == "bigint") return i.toString();
    return i;
  }, t);
}
function xi(e9 = 7500) {
  let t = rt.map(([r, ...n]) => `${r} ${n.map((i) => typeof i == "string" ? i : JSON.stringify(i)).join(" ")}`).join(`
`);
  return t.length < e9 ? t : t.slice(-e9);
}
function bi() {
  rt.length = 0;
}
var Si = V(Ai(), 1);
function Jr(e9) {
  let t = (0, Si.default)(e9);
  if (t === 0) return e9;
  let r = new RegExp(`^[ \\t]{${t}}`, "gm");
  return e9.replace(r, "");
}
var vi = "prisma+postgres", Ut = `${vi}:`;
function Ci(e9) {
  return (e9 == null ? void 0 : e9.toString().startsWith(`${Ut}//`)) ?? false;
}
function Wr(e9) {
  if (!Ci(e9)) return false;
  let { host: t } = new URL(e9);
  return t.includes("localhost") || t.includes("127.0.0.1") || t.includes("[::1]");
}
var ot = {};
Ae(ot, { error: () => Zl, info: () => zl, log: () => Kl, query: () => Yl, should: () => Oi, tags: () => it, warn: () => Gr });
var it = { error: de("prisma:error"), warn: et("prisma:warn"), info: Y("prisma:info"), query: me("prisma:query") }, Oi = { warn: () => !process.env.PRISMA_DISABLE_WARNINGS };
function Kl(...e9) {
  console.log(...e9);
}
function Gr(e9, ...t) {
  Oi.warn() && console.warn(`${it.warn} ${e9}`, ...t);
}
function zl(e9, ...t) {
  console.info(`${it.info} ${e9}`, ...t);
}
function Zl(e9, ...t) {
  console.error(`${it.error} ${e9}`, ...t);
}
function Yl(e9, ...t) {
  console.log(`${it.query} ${e9}`, ...t);
}
function X(e9, t) {
  throw new Error(t);
}
function Kr({ onlyFirst: e9 = false } = {}) {
  let r = ["[\\u001B\\u009B][[\\]()#;?]*(?:(?:(?:(?:;[-a-zA-Z\\d\\/#&.:=?%@~_]+)*|[a-zA-Z\\d]+(?:;[-a-zA-Z\\d\\/#&.:=?%@~_]*)*)?(?:\\u0007|\\u001B\\u005C|\\u009C))", "(?:(?:\\d{1,4}(?:;\\d{0,4})*)?[\\dA-PR-TZcf-nq-uy=><~]))"].join("|");
  return new RegExp(r, e9 ? void 0 : "g");
}
var Xl = Kr();
function Se(e9) {
  if (typeof e9 != "string") throw new TypeError(`Expected a \`string\`, got \`${typeof e9}\``);
  return e9.replace(Xl, "");
}
var st = V(path__default);
function zr(e9) {
  return st.default.sep === st.default.posix.sep ? e9 : e9.split(st.default.sep).join(st.default.posix.sep);
}
function Zr(e9, t) {
  return Object.prototype.hasOwnProperty.call(e9, t);
}
function Bt(e9, t) {
  let r = {};
  for (let n of Object.keys(e9)) r[n] = t(e9[n], n);
  return r;
}
function Yr(e9, t) {
  if (e9.length === 0) return;
  let r = e9[0];
  for (let n = 1; n < e9.length; n++) t(r, e9[n]) < 0 && (r = e9[n]);
  return r;
}
function at(e9, t) {
  Object.defineProperty(e9, "name", { value: t, configurable: true });
}
var Fi = /* @__PURE__ */ new Set(), Xr = (e9, t, ...r) => {
  Fi.has(e9) || (Fi.add(e9), Gr(t, ...r));
};
function ve(e9) {
  return e9 instanceof Date || Object.prototype.toString.call(e9) === "[object Date]";
}
function Qt(e9) {
  return e9.toString() !== "Invalid Date";
}
var Mi = dist;
function Ce(e9) {
  return Mi.Decimal.isDecimal(e9) ? true : e9 !== null && typeof e9 == "object" && typeof e9.s == "number" && typeof e9.e == "number" && typeof e9.toFixed == "function" && Array.isArray(e9.d);
}
var no = dist;
var lt = {};
Ae(lt, { ModelAction: () => Re, datamodelEnumToSchemaEnum: () => ec, datamodelSchemaEnumToSchemaEnum: () => tc });
function ec(e9) {
  return { name: e9.name, data: e9.values.map((t) => ({ key: t.name, value: t.dbName ?? t.name })) };
}
function tc(e9) {
  return { name: e9.name, data: e9.values.map((t) => ({ key: t, value: t })) };
}
var Re = ((P2) => (P2.findUnique = "findUnique", P2.findUniqueOrThrow = "findUniqueOrThrow", P2.findFirst = "findFirst", P2.findFirstOrThrow = "findFirstOrThrow", P2.findMany = "findMany", P2.create = "create", P2.createMany = "createMany", P2.createManyAndReturn = "createManyAndReturn", P2.update = "update", P2.updateMany = "updateMany", P2.updateManyAndReturn = "updateManyAndReturn", P2.upsert = "upsert", P2.delete = "delete", P2.deleteMany = "deleteMany", P2.groupBy = "groupBy", P2.count = "count", P2.aggregate = "aggregate", P2.findRaw = "findRaw", P2.aggregateRaw = "aggregateRaw", P2))(Re || {});
var $i = V(ki());
var Li = V(require$$3$1);
var Di = { keyword: Y, entity: Y, value: (e9) => j(me(e9)), punctuation: me, directive: Y, function: Y, variable: (e9) => j(me(e9)), string: (e9) => j(Xe(e9)), boolean: et, number: Y, comment: tt };
var rc = (e9) => e9, Ht = {}, nc = 0, f = { manual: Ht.Prism && Ht.Prism.manual, disableWorkerMessageHandler: Ht.Prism && Ht.Prism.disableWorkerMessageHandler, util: { encode: function(e9) {
  if (e9 instanceof B) {
    let t = e9;
    return new B(t.type, f.util.encode(t.content), t.alias);
  } else return Array.isArray(e9) ? e9.map(f.util.encode) : e9.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\u00a0/g, " ");
}, type: function(e9) {
  return Object.prototype.toString.call(e9).slice(8, -1);
}, objId: function(e9) {
  return e9.__id || Object.defineProperty(e9, "__id", { value: ++nc }), e9.__id;
}, clone: function e(t, r) {
  let n, i, o = f.util.type(t);
  switch (r = r || {}, o) {
    case "Object":
      if (i = f.util.objId(t), r[i]) return r[i];
      n = {}, r[i] = n;
      for (let s in t) t.hasOwnProperty(s) && (n[s] = e(t[s], r));
      return n;
    case "Array":
      return i = f.util.objId(t), r[i] ? r[i] : (n = [], r[i] = n, t.forEach(function(s, a) {
        n[a] = e(s, r);
      }), n);
    default:
      return t;
  }
} }, languages: { extend: function(e9, t) {
  let r = f.util.clone(f.languages[e9]);
  for (let n in t) r[n] = t[n];
  return r;
}, insertBefore: function(e9, t, r, n) {
  n = n || f.languages;
  let i = n[e9], o = {};
  for (let a in i) if (i.hasOwnProperty(a)) {
    if (a == t) for (let l in r) r.hasOwnProperty(l) && (o[l] = r[l]);
    r.hasOwnProperty(a) || (o[a] = i[a]);
  }
  let s = n[e9];
  return n[e9] = o, f.languages.DFS(f.languages, function(a, l) {
    l === s && a != e9 && (this[a] = o);
  }), o;
}, DFS: function e2(t, r, n, i) {
  i = i || {};
  let o = f.util.objId;
  for (let s in t) if (t.hasOwnProperty(s)) {
    r.call(t, s, t[s], n || s);
    let a = t[s], l = f.util.type(a);
    l === "Object" && !i[o(a)] ? (i[o(a)] = true, e2(a, r, null, i)) : l === "Array" && !i[o(a)] && (i[o(a)] = true, e2(a, r, s, i));
  }
} }, plugins: {}, highlight: function(e9, t, r) {
  let n = { code: e9, grammar: t, language: r };
  return f.hooks.run("before-tokenize", n), n.tokens = f.tokenize(n.code, n.grammar), f.hooks.run("after-tokenize", n), B.stringify(f.util.encode(n.tokens), n.language);
}, matchGrammar: function(e9, t, r, n, i, o, s) {
  for (let E in r) {
    if (!r.hasOwnProperty(E) || !r[E]) continue;
    if (E == s) return;
    let C = r[E];
    C = f.util.type(C) === "Array" ? C : [C];
    for (let re2 = 0; re2 < C.length; ++re2) {
      let R = C[re2], P2 = R.inside, q = !!R.lookbehind, Pe = !!R.greedy, Vr = 0, wl = R.alias;
      if (Pe && !R.pattern.global) {
        let _ = R.pattern.toString().match(/[imuy]*$/)[0];
        R.pattern = RegExp(R.pattern.source, _ + "g");
      }
      R = R.pattern || R;
      for (let _ = n, ne = i; _ < t.length; ne += t[_].length, ++_) {
        let Ke = t[_];
        if (t.length > e9.length) return;
        if (Ke instanceof B) continue;
        if (Pe && _ != t.length - 1) {
          R.lastIndex = ne;
          var p = R.exec(e9);
          if (!p) break;
          var u = p.index + (q ? p[1].length : 0), y = p.index + p[0].length, a = _, l = ne;
          for (let bl = t.length; a < bl && (l < y || !t[a].type && !t[a - 1].greedy); ++a) l += t[a].length, u >= l && (++_, ne = l);
          if (t[_] instanceof B) continue;
          c = a - _, Ke = e9.slice(ne, l), p.index -= ne;
        } else {
          R.lastIndex = 0;
          var p = R.exec(Ke), c = 1;
        }
        if (!p) {
          if (o) break;
          continue;
        }
        q && (Vr = p[1] ? p[1].length : 0);
        var u = p.index + Vr, p = p[0].slice(Vr), y = u + p.length, h = Ke.slice(0, u), g = Ke.slice(y);
        let Lt = [_, c];
        h && (++_, ne += h.length, Lt.push(h));
        let xl = new B(E, P2 ? f.tokenize(p, P2) : p, wl, p, Pe);
        if (Lt.push(xl), g && Lt.push(g), Array.prototype.splice.apply(t, Lt), c != 1 && f.matchGrammar(e9, t, r, _, ne, true, E), o) break;
      }
    }
  }
}, tokenize: function(e9, t) {
  let r = [e9], n = t.rest;
  if (n) {
    for (let i in n) t[i] = n[i];
    delete t.rest;
  }
  return f.matchGrammar(e9, r, t, 0, 0, false), r;
}, hooks: { all: {}, add: function(e9, t) {
  let r = f.hooks.all;
  r[e9] = r[e9] || [], r[e9].push(t);
}, run: function(e9, t) {
  let r = f.hooks.all[e9];
  if (!(!r || !r.length)) for (var n = 0, i; i = r[n++]; ) i(t);
} }, Token: B };
f.languages.clike = { comment: [{ pattern: /(^|[^\\])\/\*[\s\S]*?(?:\*\/|$)/, lookbehind: true }, { pattern: /(^|[^\\:])\/\/.*/, lookbehind: true, greedy: true }], string: { pattern: /(["'])(?:\\(?:\r\n|[\s\S])|(?!\1)[^\\\r\n])*\1/, greedy: true }, "class-name": { pattern: /((?:\b(?:class|interface|extends|implements|trait|instanceof|new)\s+)|(?:catch\s+\())[\w.\\]+/i, lookbehind: true, inside: { punctuation: /[.\\]/ } }, keyword: /\b(?:if|else|while|do|for|return|in|instanceof|function|new|try|throw|catch|finally|null|break|continue)\b/, boolean: /\b(?:true|false)\b/, function: /\w+(?=\()/, number: /\b0x[\da-f]+\b|(?:\b\d+\.?\d*|\B\.\d+)(?:e[+-]?\d+)?/i, operator: /--?|\+\+?|!=?=?|<=?|>=?|==?=?|&&?|\|\|?|\?|\*|\/|~|\^|%/, punctuation: /[{}[\];(),.:]/ };
f.languages.javascript = f.languages.extend("clike", { "class-name": [f.languages.clike["class-name"], { pattern: /(^|[^$\w\xA0-\uFFFF])[_$A-Z\xA0-\uFFFF][$\w\xA0-\uFFFF]*(?=\.(?:prototype|constructor))/, lookbehind: true }], keyword: [{ pattern: /((?:^|})\s*)(?:catch|finally)\b/, lookbehind: true }, { pattern: /(^|[^.])\b(?:as|async(?=\s*(?:function\b|\(|[$\w\xA0-\uFFFF]|$))|await|break|case|class|const|continue|debugger|default|delete|do|else|enum|export|extends|for|from|function|get|if|implements|import|in|instanceof|interface|let|new|null|of|package|private|protected|public|return|set|static|super|switch|this|throw|try|typeof|undefined|var|void|while|with|yield)\b/, lookbehind: true }], number: /\b(?:(?:0[xX](?:[\dA-Fa-f](?:_[\dA-Fa-f])?)+|0[bB](?:[01](?:_[01])?)+|0[oO](?:[0-7](?:_[0-7])?)+)n?|(?:\d(?:_\d)?)+n|NaN|Infinity)\b|(?:\b(?:\d(?:_\d)?)+\.?(?:\d(?:_\d)?)*|\B\.(?:\d(?:_\d)?)+)(?:[Ee][+-]?(?:\d(?:_\d)?)+)?/, function: /[_$a-zA-Z\xA0-\uFFFF][$\w\xA0-\uFFFF]*(?=\s*(?:\.\s*(?:apply|bind|call)\s*)?\()/, operator: /-[-=]?|\+[+=]?|!=?=?|<<?=?|>>?>?=?|=(?:==?|>)?|&[&=]?|\|[|=]?|\*\*?=?|\/=?|~|\^=?|%=?|\?|\.{3}/ });
f.languages.javascript["class-name"][0].pattern = /(\b(?:class|interface|extends|implements|instanceof|new)\s+)[\w.\\]+/;
f.languages.insertBefore("javascript", "keyword", { regex: { pattern: /((?:^|[^$\w\xA0-\uFFFF."'\])\s])\s*)\/(\[(?:[^\]\\\r\n]|\\.)*]|\\.|[^/\\\[\r\n])+\/[gimyus]{0,6}(?=\s*($|[\r\n,.;})\]]))/, lookbehind: true, greedy: true }, "function-variable": { pattern: /[_$a-zA-Z\xA0-\uFFFF][$\w\xA0-\uFFFF]*(?=\s*[=:]\s*(?:async\s*)?(?:\bfunction\b|(?:\((?:[^()]|\([^()]*\))*\)|[_$a-zA-Z\xA0-\uFFFF][$\w\xA0-\uFFFF]*)\s*=>))/, alias: "function" }, parameter: [{ pattern: /(function(?:\s+[_$A-Za-z\xA0-\uFFFF][$\w\xA0-\uFFFF]*)?\s*\(\s*)(?!\s)(?:[^()]|\([^()]*\))+?(?=\s*\))/, lookbehind: true, inside: f.languages.javascript }, { pattern: /[_$a-z\xA0-\uFFFF][$\w\xA0-\uFFFF]*(?=\s*=>)/i, inside: f.languages.javascript }, { pattern: /(\(\s*)(?!\s)(?:[^()]|\([^()]*\))+?(?=\s*\)\s*=>)/, lookbehind: true, inside: f.languages.javascript }, { pattern: /((?:\b|\s|^)(?!(?:as|async|await|break|case|catch|class|const|continue|debugger|default|delete|do|else|enum|export|extends|finally|for|from|function|get|if|implements|import|in|instanceof|interface|let|new|null|of|package|private|protected|public|return|set|static|super|switch|this|throw|try|typeof|undefined|var|void|while|with|yield)(?![$\w\xA0-\uFFFF]))(?:[_$A-Za-z\xA0-\uFFFF][$\w\xA0-\uFFFF]*\s*)\(\s*)(?!\s)(?:[^()]|\([^()]*\))+?(?=\s*\)\s*\{)/, lookbehind: true, inside: f.languages.javascript }], constant: /\b[A-Z](?:[A-Z_]|\dx?)*\b/ });
f.languages.markup && f.languages.markup.tag.addInlined("script", "javascript");
f.languages.js = f.languages.javascript;
f.languages.typescript = f.languages.extend("javascript", { keyword: /\b(?:abstract|as|async|await|break|case|catch|class|const|constructor|continue|debugger|declare|default|delete|do|else|enum|export|extends|finally|for|from|function|get|if|implements|import|in|instanceof|interface|is|keyof|let|module|namespace|new|null|of|package|private|protected|public|readonly|return|require|set|static|super|switch|this|throw|try|type|typeof|var|void|while|with|yield)\b/, builtin: /\b(?:string|Function|any|number|boolean|Array|symbol|console|Promise|unknown|never)\b/ });
f.languages.ts = f.languages.typescript;
function B(e9, t, r, n, i) {
  this.type = e9, this.content = t, this.alias = r, this.length = (n || "").length | 0, this.greedy = !!i;
}
B.stringify = function(e9, t) {
  return typeof e9 == "string" ? e9 : Array.isArray(e9) ? e9.map(function(r) {
    return B.stringify(r, t);
  }).join("") : ic(e9.type)(e9.content);
};
function ic(e9) {
  return Di[e9] || rc;
}
function Ni(e9) {
  return oc(e9, f.languages.javascript);
}
function oc(e9, t) {
  return f.tokenize(e9, t).map((n) => B.stringify(n)).join("");
}
function _i(e9) {
  return Jr(e9);
}
var Jt = class e3 {
  constructor(t, r) {
    __publicField(this, "firstLineNumber");
    __publicField(this, "lines");
    this.firstLineNumber = t, this.lines = r;
  }
  static read(t) {
    let r;
    try {
      r = Li.default.readFileSync(t, "utf-8");
    } catch {
      return null;
    }
    return e3.fromContent(r);
  }
  static fromContent(t) {
    let r = t.split(/\r?\n/);
    return new e3(1, r);
  }
  get lastLineNumber() {
    return this.firstLineNumber + this.lines.length - 1;
  }
  mapLineAt(t, r) {
    if (t < this.firstLineNumber || t > this.lines.length + this.firstLineNumber) return this;
    let n = t - this.firstLineNumber, i = [...this.lines];
    return i[n] = r(i[n]), new e3(this.firstLineNumber, i);
  }
  mapLines(t) {
    return new e3(this.firstLineNumber, this.lines.map((r, n) => t(r, this.firstLineNumber + n)));
  }
  lineAt(t) {
    return this.lines[t - this.firstLineNumber];
  }
  prependSymbolAt(t, r) {
    return this.mapLines((n, i) => i === t ? `${r} ${n}` : `  ${n}`);
  }
  slice(t, r) {
    let n = this.lines.slice(t - 1, r).join(`
`);
    return new e3(t, _i(n).split(`
`));
  }
  highlight() {
    let t = Ni(this.toString());
    return new e3(this.firstLineNumber, t.split(`
`));
  }
  toString() {
    return this.lines.join(`
`);
  }
};
var sc = { red: de, gray: tt, dim: Ze, bold: j, underline: Ye, highlightSource: (e9) => e9.highlight() }, ac = { red: (e9) => e9, gray: (e9) => e9, dim: (e9) => e9, bold: (e9) => e9, underline: (e9) => e9, highlightSource: (e9) => e9 };
function lc({ message: e9, originalMethod: t, isPanic: r, callArguments: n }) {
  return { functionName: `prisma.${t}()`, message: e9, isPanic: r ?? false, callArguments: n };
}
function cc({ callsite: e9, message: t, originalMethod: r, isPanic: n, callArguments: i }, o) {
  var _a4;
  let s = lc({ message: t, originalMethod: r, isPanic: n, callArguments: i });
  if (!e9 || typeof window < "u" || process.env.NODE_ENV === "production") return s;
  let a = e9.getLocation();
  if (!a || !a.lineNumber || !a.columnNumber) return s;
  let l = Math.max(1, a.lineNumber - 3), c = (_a4 = Jt.read(a.fileName)) == null ? void 0 : _a4.slice(l, a.lineNumber), u = c == null ? void 0 : c.lineAt(a.lineNumber);
  if (c && u) {
    let p = pc(u), y = uc(u);
    if (!y) return s;
    s.functionName = `${y.code})`, s.location = a, n || (c = c.mapLineAt(a.lineNumber, (g) => g.slice(0, y.openingBraceIndex))), c = o.highlightSource(c);
    let h = String(c.lastLineNumber).length;
    if (s.contextLines = c.mapLines((g, E) => o.gray(String(E).padStart(h)) + " " + g).mapLines((g) => o.dim(g)).prependSymbolAt(a.lineNumber, o.bold(o.red("→"))), i) {
      let g = p + h + 1;
      g += 2, s.callArguments = (0, $i.default)(i, g).slice(g);
    }
  }
  return s;
}
function uc(e9) {
  let t = Object.keys(Re).join("|"), n = new RegExp(String.raw`\.(${t})\(`).exec(e9);
  if (n) {
    let i = n.index + n[0].length, o = e9.lastIndexOf(" ", n.index) + 1;
    return { code: e9.slice(o, i), openingBraceIndex: i };
  }
  return null;
}
function pc(e9) {
  let t = 0;
  for (let r = 0; r < e9.length; r++) {
    if (e9.charAt(r) !== " ") return t;
    t++;
  }
  return t;
}
function dc({ functionName: e9, location: t, message: r, isPanic: n, contextLines: i, callArguments: o }, s) {
  let a = [""], l = t ? " in" : ":";
  if (n ? (a.push(s.red(`Oops, an unknown error occurred! This is ${s.bold("on us")}, you did nothing wrong.`)), a.push(s.red(`It occurred in the ${s.bold(`\`${e9}\``)} invocation${l}`))) : a.push(s.red(`Invalid ${s.bold(`\`${e9}\``)} invocation${l}`)), t && a.push(s.underline(mc(t))), i) {
    a.push("");
    let c = [i.toString()];
    o && (c.push(o), c.push(s.dim(")"))), a.push(c.join("")), o && a.push("");
  } else a.push(""), o && a.push(o), a.push("");
  return a.push(r), a.join(`
`);
}
function mc(e9) {
  let t = [e9.fileName];
  return e9.lineNumber && t.push(String(e9.lineNumber)), e9.columnNumber && t.push(String(e9.columnNumber)), t.join(":");
}
function Wt(e9) {
  let t = e9.showColors ? sc : ac, r;
  return r = cc(e9, t), dc(r, t);
}
var Wi = V(en());
function ji(e9, t, r) {
  let n = Bi(e9), i = fc(n), o = yc(i);
  o ? Gt(o, t, r) : t.addErrorMessage(() => "Unknown error");
}
function Bi(e9) {
  return e9.errors.flatMap((t) => t.kind === "Union" ? Bi(t) : [t]);
}
function fc(e9) {
  let t = /* @__PURE__ */ new Map(), r = [];
  for (let n of e9) {
    if (n.kind !== "InvalidArgumentType") {
      r.push(n);
      continue;
    }
    let i = `${n.selectionPath.join(".")}:${n.argumentPath.join(".")}`, o = t.get(i);
    o ? t.set(i, { ...n, argument: { ...n.argument, typeNames: gc(o.argument.typeNames, n.argument.typeNames) } }) : t.set(i, n);
  }
  return r.push(...t.values()), r;
}
function gc(e9, t) {
  return [...new Set(e9.concat(t))];
}
function yc(e9) {
  return Yr(e9, (t, r) => {
    let n = Vi(t), i = Vi(r);
    return n !== i ? n - i : Ui(t) - Ui(r);
  });
}
function Vi(e9) {
  let t = 0;
  return Array.isArray(e9.selectionPath) && (t += e9.selectionPath.length), Array.isArray(e9.argumentPath) && (t += e9.argumentPath.length), t;
}
function Ui(e9) {
  switch (e9.kind) {
    case "InvalidArgumentValue":
    case "ValueTooLarge":
      return 20;
    case "InvalidArgumentType":
      return 10;
    case "RequiredArgumentMissing":
      return -10;
    default:
      return 0;
  }
}
var $ = class {
  constructor(t, r) {
    __publicField(this, "isRequired", false);
    this.name = t;
    this.value = r;
  }
  makeRequired() {
    return this.isRequired = true, this;
  }
  write(t) {
    let { colors: { green: r } } = t.context;
    t.addMarginSymbol(r(this.isRequired ? "+" : "?")), t.write(r(this.name)), this.isRequired || t.write(r("?")), t.write(r(": ")), typeof this.value == "string" ? t.write(r(this.value)) : t.write(this.value);
  }
};
Hi();
var ke = class {
  constructor(t = 0, r) {
    __publicField(this, "lines", []);
    __publicField(this, "currentLine", "");
    __publicField(this, "currentIndent", 0);
    __publicField(this, "marginSymbol");
    __publicField(this, "afterNextNewLineCallback");
    this.context = r;
    this.currentIndent = t;
  }
  write(t) {
    return typeof t == "string" ? this.currentLine += t : t.write(this), this;
  }
  writeJoined(t, r, n = (i, o) => o.write(i)) {
    let i = r.length - 1;
    for (let o = 0; o < r.length; o++) n(r[o], this), o !== i && this.write(t);
    return this;
  }
  writeLine(t) {
    return this.write(t).newLine();
  }
  newLine() {
    this.lines.push(this.indentedCurrentLine()), this.currentLine = "", this.marginSymbol = void 0;
    let t = this.afterNextNewLineCallback;
    return this.afterNextNewLineCallback = void 0, t == null ? void 0 : t(), this;
  }
  withIndent(t) {
    return this.indent(), t(this), this.unindent(), this;
  }
  afterNextNewline(t) {
    return this.afterNextNewLineCallback = t, this;
  }
  indent() {
    return this.currentIndent++, this;
  }
  unindent() {
    return this.currentIndent > 0 && this.currentIndent--, this;
  }
  addMarginSymbol(t) {
    return this.marginSymbol = t, this;
  }
  toString() {
    return this.lines.concat(this.indentedCurrentLine()).join(`
`);
  }
  getCurrentLineLength() {
    return this.currentLine.length;
  }
  indentedCurrentLine() {
    let t = this.currentLine.padStart(this.currentLine.length + 2 * this.currentIndent);
    return this.marginSymbol ? this.marginSymbol + t.slice(1) : t;
  }
};
Qi();
var Kt = class {
  constructor(t) {
    this.value = t;
  }
  write(t) {
    t.write(this.value);
  }
  markAsError() {
    this.value.markAsError();
  }
};
var zt = (e9) => e9, Zt = { bold: zt, red: zt, green: zt, dim: zt, enabled: false }, Ji = { bold: j, red: de, green: Xe, dim: Ze, enabled: true }, Oe = { write(e9) {
  e9.writeLine(",");
} };
var W = class {
  constructor(t) {
    __publicField(this, "isUnderlined", false);
    __publicField(this, "color", (t) => t);
    this.contents = t;
  }
  underline() {
    return this.isUnderlined = true, this;
  }
  setColor(t) {
    return this.color = t, this;
  }
  write(t) {
    let r = t.getCurrentLineLength();
    t.write(this.color(this.contents)), this.isUnderlined && t.afterNextNewline(() => {
      t.write(" ".repeat(r)).writeLine(this.color("~".repeat(this.contents.length)));
    });
  }
};
var oe = class {
  constructor() {
    __publicField(this, "hasError", false);
  }
  markAsError() {
    return this.hasError = true, this;
  }
};
var Ie = class extends oe {
  constructor() {
    super(...arguments);
    __publicField(this, "items", []);
  }
  addItem(t) {
    return this.items.push(new Kt(t)), this;
  }
  getField(t) {
    return this.items[t];
  }
  getPrintWidth() {
    return this.items.length === 0 ? 2 : Math.max(...this.items.map((r) => r.value.getPrintWidth())) + 2;
  }
  write(t) {
    if (this.items.length === 0) {
      this.writeEmpty(t);
      return;
    }
    this.writeWithItems(t);
  }
  writeEmpty(t) {
    let r = new W("[]");
    this.hasError && r.setColor(t.context.colors.red).underline(), t.write(r);
  }
  writeWithItems(t) {
    let { colors: r } = t.context;
    t.writeLine("[").withIndent(() => t.writeJoined(Oe, this.items).newLine()).write("]"), this.hasError && t.afterNextNewline(() => {
      t.writeLine(r.red("~".repeat(this.getPrintWidth())));
    });
  }
  asObject() {
  }
};
var Fe = class e4 extends oe {
  constructor() {
    super(...arguments);
    __publicField(this, "fields", {});
    __publicField(this, "suggestions", []);
  }
  addField(t) {
    this.fields[t.name] = t;
  }
  addSuggestion(t) {
    this.suggestions.push(t);
  }
  getField(t) {
    return this.fields[t];
  }
  getDeepField(t) {
    let [r, ...n] = t, i = this.getField(r);
    if (!i) return;
    let o = i;
    for (let s of n) {
      let a;
      if (o.value instanceof e4 ? a = o.value.getField(s) : o.value instanceof Ie && (a = o.value.getField(Number(s))), !a) return;
      o = a;
    }
    return o;
  }
  getDeepFieldValue(t) {
    var _a4;
    return t.length === 0 ? this : (_a4 = this.getDeepField(t)) == null ? void 0 : _a4.value;
  }
  hasField(t) {
    return !!this.getField(t);
  }
  removeAllFields() {
    this.fields = {};
  }
  removeField(t) {
    delete this.fields[t];
  }
  getFields() {
    return this.fields;
  }
  isEmpty() {
    return Object.keys(this.fields).length === 0;
  }
  getFieldValue(t) {
    var _a4;
    return (_a4 = this.getField(t)) == null ? void 0 : _a4.value;
  }
  getDeepSubSelectionValue(t) {
    let r = this;
    for (let n of t) {
      if (!(r instanceof e4)) return;
      let i = r.getSubSelectionValue(n);
      if (!i) return;
      r = i;
    }
    return r;
  }
  getDeepSelectionParent(t) {
    let r = this.getSelectionParent();
    if (!r) return;
    let n = r;
    for (let i of t) {
      let o = n.value.getFieldValue(i);
      if (!o || !(o instanceof e4)) return;
      let s = o.getSelectionParent();
      if (!s) return;
      n = s;
    }
    return n;
  }
  getSelectionParent() {
    var _a4, _b2;
    let t = (_a4 = this.getField("select")) == null ? void 0 : _a4.value.asObject();
    if (t) return { kind: "select", value: t };
    let r = (_b2 = this.getField("include")) == null ? void 0 : _b2.value.asObject();
    if (r) return { kind: "include", value: r };
  }
  getSubSelectionValue(t) {
    var _a4;
    return (_a4 = this.getSelectionParent()) == null ? void 0 : _a4.value.fields[t].value;
  }
  getPrintWidth() {
    let t = Object.values(this.fields);
    return t.length == 0 ? 2 : Math.max(...t.map((n) => n.getPrintWidth())) + 2;
  }
  write(t) {
    let r = Object.values(this.fields);
    if (r.length === 0 && this.suggestions.length === 0) {
      this.writeEmpty(t);
      return;
    }
    this.writeWithContents(t, r);
  }
  asObject() {
    return this;
  }
  writeEmpty(t) {
    let r = new W("{}");
    this.hasError && r.setColor(t.context.colors.red).underline(), t.write(r);
  }
  writeWithContents(t, r) {
    t.writeLine("{").withIndent(() => {
      t.writeJoined(Oe, [...r, ...this.suggestions]).newLine();
    }), t.write("}"), this.hasError && t.afterNextNewline(() => {
      t.writeLine(t.context.colors.red("~".repeat(this.getPrintWidth())));
    });
  }
};
var k = class extends oe {
  constructor(r) {
    super();
    this.text = r;
  }
  getPrintWidth() {
    return this.text.length;
  }
  write(r) {
    let n = new W(this.text);
    this.hasError && n.underline().setColor(r.context.colors.red), r.write(n);
  }
  asObject() {
  }
};
var ct = class {
  constructor() {
    __publicField(this, "fields", []);
  }
  addField(t, r) {
    return this.fields.push({ write(n) {
      let { green: i, dim: o } = n.context.colors;
      n.write(i(o(`${t}: ${r}`))).addMarginSymbol(i(o("+")));
    } }), this;
  }
  write(t) {
    let { colors: { green: r } } = t.context;
    t.writeLine(r("{")).withIndent(() => {
      t.writeJoined(Oe, this.fields).newLine();
    }).write(r("}")).addMarginSymbol(r("+"));
  }
};
function Gt(e9, t, r) {
  switch (e9.kind) {
    case "MutuallyExclusiveFields":
      hc(e9, t);
      break;
    case "IncludeOnScalar":
      wc(e9, t);
      break;
    case "EmptySelection":
      xc(e9, t, r);
      break;
    case "UnknownSelectionField":
      Pc(e9, t);
      break;
    case "InvalidSelectionValue":
      Ac(e9, t);
      break;
    case "UnknownArgument":
      Sc(e9, t);
      break;
    case "UnknownInputField":
      vc(e9, t);
      break;
    case "RequiredArgumentMissing":
      Cc(e9, t);
      break;
    case "InvalidArgumentType":
      Rc(e9, t);
      break;
    case "InvalidArgumentValue":
      kc(e9, t);
      break;
    case "ValueTooLarge":
      Oc(e9, t);
      break;
    case "SomeFieldsMissing":
      Ic(e9, t);
      break;
    case "TooManyFieldsGiven":
      Fc(e9, t);
      break;
    case "Union":
      ji(e9, t, r);
      break;
    default:
      throw new Error("not implemented: " + e9.kind);
  }
}
function hc(e9, t) {
  var _a4, _b2, _c4;
  let r = (_a4 = t.arguments.getDeepSubSelectionValue(e9.selectionPath)) == null ? void 0 : _a4.asObject();
  r && ((_b2 = r.getField(e9.firstField)) == null ? void 0 : _b2.markAsError(), (_c4 = r.getField(e9.secondField)) == null ? void 0 : _c4.markAsError()), t.addErrorMessage((n) => `Please ${n.bold("either")} use ${n.green(`\`${e9.firstField}\``)} or ${n.green(`\`${e9.secondField}\``)}, but ${n.red("not both")} at the same time.`);
}
function wc(e9, t) {
  var _a4, _b2;
  let [r, n] = Me(e9.selectionPath), i = e9.outputType, o = (_a4 = t.arguments.getDeepSelectionParent(r)) == null ? void 0 : _a4.value;
  if (o && ((_b2 = o.getField(n)) == null ? void 0 : _b2.markAsError(), i)) for (let s of i.fields) s.isRelation && o.addSuggestion(new $(s.name, "true"));
  t.addErrorMessage((s) => {
    let a = `Invalid scalar field ${s.red(`\`${n}\``)} for ${s.bold("include")} statement`;
    return i ? a += ` on model ${s.bold(i.name)}. ${ut(s)}` : a += ".", a += `
Note that ${s.bold("include")} statements only accept relation fields.`, a;
  });
}
function xc(e9, t, r) {
  var _a4, _b2;
  let n = (_a4 = t.arguments.getDeepSubSelectionValue(e9.selectionPath)) == null ? void 0 : _a4.asObject();
  if (n) {
    let i = (_b2 = n.getField("omit")) == null ? void 0 : _b2.value.asObject();
    if (i) {
      bc(e9, t, i);
      return;
    }
    if (n.hasField("select")) {
      Ec(e9, t);
      return;
    }
  }
  if (r == null ? void 0 : r[ie(e9.outputType.name)]) {
    Tc(e9, t);
    return;
  }
  t.addErrorMessage(() => `Unknown field at "${e9.selectionPath.join(".")} selection"`);
}
function bc(e9, t, r) {
  r.removeAllFields();
  for (let n of e9.outputType.fields) r.addSuggestion(new $(n.name, "false"));
  t.addErrorMessage((n) => `The ${n.red("omit")} statement includes every field of the model ${n.bold(e9.outputType.name)}. At least one field must be included in the result`);
}
function Ec(e9, t) {
  var _a4;
  let r = e9.outputType, n = (_a4 = t.arguments.getDeepSelectionParent(e9.selectionPath)) == null ? void 0 : _a4.value, i = (n == null ? void 0 : n.isEmpty()) ?? false;
  n && (n.removeAllFields(), zi(n, r)), t.addErrorMessage((o) => i ? `The ${o.red("`select`")} statement for type ${o.bold(r.name)} must not be empty. ${ut(o)}` : `The ${o.red("`select`")} statement for type ${o.bold(r.name)} needs ${o.bold("at least one truthy value")}.`);
}
function Tc(e9, t) {
  var _a4, _b2;
  let r = new ct();
  for (let i of e9.outputType.fields) i.isRelation || r.addField(i.name, "false");
  let n = new $("omit", r).makeRequired();
  if (e9.selectionPath.length === 0) t.arguments.addSuggestion(n);
  else {
    let [i, o] = Me(e9.selectionPath), a = (_b2 = (_a4 = t.arguments.getDeepSelectionParent(i)) == null ? void 0 : _a4.value.asObject()) == null ? void 0 : _b2.getField(o);
    if (a) {
      let l = (a == null ? void 0 : a.value.asObject()) ?? new Fe();
      l.addSuggestion(n), a.value = l;
    }
  }
  t.addErrorMessage((i) => `The global ${i.red("omit")} configuration excludes every field of the model ${i.bold(e9.outputType.name)}. At least one field must be included in the result`);
}
function Pc(e9, t) {
  let r = Zi(e9.selectionPath, t);
  if (r.parentKind !== "unknown") {
    r.field.markAsError();
    let n = r.parent;
    switch (r.parentKind) {
      case "select":
        zi(n, e9.outputType);
        break;
      case "include":
        Mc(n, e9.outputType);
        break;
      case "omit":
        Dc(n, e9.outputType);
        break;
    }
  }
  t.addErrorMessage((n) => {
    let i = [`Unknown field ${n.red(`\`${r.fieldName}\``)}`];
    return r.parentKind !== "unknown" && i.push(`for ${n.bold(r.parentKind)} statement`), i.push(`on model ${n.bold(`\`${e9.outputType.name}\``)}.`), i.push(ut(n)), i.join(" ");
  });
}
function Ac(e9, t) {
  let r = Zi(e9.selectionPath, t);
  r.parentKind !== "unknown" && r.field.value.markAsError(), t.addErrorMessage((n) => `Invalid value for selection field \`${n.red(r.fieldName)}\`: ${e9.underlyingError}`);
}
function Sc(e9, t) {
  var _a4, _b2;
  let r = e9.argumentPath[0], n = (_a4 = t.arguments.getDeepSubSelectionValue(e9.selectionPath)) == null ? void 0 : _a4.asObject();
  n && ((_b2 = n.getField(r)) == null ? void 0 : _b2.markAsError(), Nc(n, e9.arguments)), t.addErrorMessage((i) => Gi(i, r, e9.arguments.map((o) => o.name)));
}
function vc(e9, t) {
  var _a4, _b2, _c4;
  let [r, n] = Me(e9.argumentPath), i = (_a4 = t.arguments.getDeepSubSelectionValue(e9.selectionPath)) == null ? void 0 : _a4.asObject();
  if (i) {
    (_b2 = i.getDeepField(e9.argumentPath)) == null ? void 0 : _b2.markAsError();
    let o = (_c4 = i.getDeepFieldValue(r)) == null ? void 0 : _c4.asObject();
    o && Yi(o, e9.inputType);
  }
  t.addErrorMessage((o) => Gi(o, n, e9.inputType.fields.map((s) => s.name)));
}
function Gi(e9, t, r) {
  let n = [`Unknown argument \`${e9.red(t)}\`.`], i = Lc(t, r);
  return i && n.push(`Did you mean \`${e9.green(i)}\`?`), r.length > 0 && n.push(ut(e9)), n.join(" ");
}
function Cc(e9, t) {
  var _a4, _b2, _c4;
  let r;
  t.addErrorMessage((l) => (r == null ? void 0 : r.value) instanceof k && r.value.text === "null" ? `Argument \`${l.green(o)}\` must not be ${l.red("null")}.` : `Argument \`${l.green(o)}\` is missing.`);
  let n = (_a4 = t.arguments.getDeepSubSelectionValue(e9.selectionPath)) == null ? void 0 : _a4.asObject();
  if (!n) return;
  let [i, o] = Me(e9.argumentPath), s = new ct(), a = (_b2 = n.getDeepFieldValue(i)) == null ? void 0 : _b2.asObject();
  if (a) {
    if (r = a.getField(o), r && a.removeField(o), e9.inputTypes.length === 1 && e9.inputTypes[0].kind === "object") {
      for (let l of e9.inputTypes[0].fields) s.addField(l.name, l.typeNames.join(" | "));
      a.addSuggestion(new $(o, s).makeRequired());
    } else {
      let l = e9.inputTypes.map(Ki).join(" | ");
      a.addSuggestion(new $(o, l).makeRequired());
    }
    if (e9.dependentArgumentPath) {
      (_c4 = n.getDeepField(e9.dependentArgumentPath)) == null ? void 0 : _c4.markAsError();
      let [, l] = Me(e9.dependentArgumentPath);
      t.addErrorMessage((c) => `Argument \`${c.green(o)}\` is required because argument \`${c.green(l)}\` was provided.`);
    }
  }
}
function Ki(e9) {
  return e9.kind === "list" ? `${Ki(e9.elementType)}[]` : e9.name;
}
function Rc(e9, t) {
  var _a4, _b2;
  let r = e9.argument.name, n = (_a4 = t.arguments.getDeepSubSelectionValue(e9.selectionPath)) == null ? void 0 : _a4.asObject();
  n && ((_b2 = n.getDeepFieldValue(e9.argumentPath)) == null ? void 0 : _b2.markAsError()), t.addErrorMessage((i) => {
    let o = Yt("or", e9.argument.typeNames.map((s) => i.green(s)));
    return `Argument \`${i.bold(r)}\`: Invalid value provided. Expected ${o}, provided ${i.red(e9.inferredType)}.`;
  });
}
function kc(e9, t) {
  var _a4, _b2;
  let r = e9.argument.name, n = (_a4 = t.arguments.getDeepSubSelectionValue(e9.selectionPath)) == null ? void 0 : _a4.asObject();
  n && ((_b2 = n.getDeepFieldValue(e9.argumentPath)) == null ? void 0 : _b2.markAsError()), t.addErrorMessage((i) => {
    let o = [`Invalid value for argument \`${i.bold(r)}\``];
    if (e9.underlyingError && o.push(`: ${e9.underlyingError}`), o.push("."), e9.argument.typeNames.length > 0) {
      let s = Yt("or", e9.argument.typeNames.map((a) => i.green(a)));
      o.push(` Expected ${s}.`);
    }
    return o.join("");
  });
}
function Oc(e9, t) {
  var _a4, _b2;
  let r = e9.argument.name, n = (_a4 = t.arguments.getDeepSubSelectionValue(e9.selectionPath)) == null ? void 0 : _a4.asObject(), i;
  if (n) {
    let s = (_b2 = n.getDeepField(e9.argumentPath)) == null ? void 0 : _b2.value;
    s == null ? void 0 : s.markAsError(), s instanceof k && (i = s.text);
  }
  t.addErrorMessage((o) => {
    let s = ["Unable to fit value"];
    return i && s.push(o.red(i)), s.push(`into a 64-bit signed integer for field \`${o.bold(r)}\``), s.join(" ");
  });
}
function Ic(e9, t) {
  var _a4, _b2;
  let r = e9.argumentPath[e9.argumentPath.length - 1], n = (_a4 = t.arguments.getDeepSubSelectionValue(e9.selectionPath)) == null ? void 0 : _a4.asObject();
  if (n) {
    let i = (_b2 = n.getDeepFieldValue(e9.argumentPath)) == null ? void 0 : _b2.asObject();
    i && Yi(i, e9.inputType);
  }
  t.addErrorMessage((i) => {
    let o = [`Argument \`${i.bold(r)}\` of type ${i.bold(e9.inputType.name)} needs`];
    return e9.constraints.minFieldCount === 1 ? e9.constraints.requiredFields ? o.push(`${i.green("at least one of")} ${Yt("or", e9.constraints.requiredFields.map((s) => `\`${i.bold(s)}\``))} arguments.`) : o.push(`${i.green("at least one")} argument.`) : o.push(`${i.green(`at least ${e9.constraints.minFieldCount}`)} arguments.`), o.push(ut(i)), o.join(" ");
  });
}
function Fc(e9, t) {
  var _a4, _b2;
  let r = e9.argumentPath[e9.argumentPath.length - 1], n = (_a4 = t.arguments.getDeepSubSelectionValue(e9.selectionPath)) == null ? void 0 : _a4.asObject(), i = [];
  if (n) {
    let o = (_b2 = n.getDeepFieldValue(e9.argumentPath)) == null ? void 0 : _b2.asObject();
    o && (o.markAsError(), i = Object.keys(o.getFields()));
  }
  t.addErrorMessage((o) => {
    let s = [`Argument \`${o.bold(r)}\` of type ${o.bold(e9.inputType.name)} needs`];
    return e9.constraints.minFieldCount === 1 && e9.constraints.maxFieldCount == 1 ? s.push(`${o.green("exactly one")} argument,`) : e9.constraints.maxFieldCount == 1 ? s.push(`${o.green("at most one")} argument,`) : s.push(`${o.green(`at most ${e9.constraints.maxFieldCount}`)} arguments,`), s.push(`but you provided ${Yt("and", i.map((a) => o.red(a)))}. Please choose`), e9.constraints.maxFieldCount === 1 ? s.push("one.") : s.push(`${e9.constraints.maxFieldCount}.`), s.join(" ");
  });
}
function zi(e9, t) {
  for (let r of t.fields) e9.hasField(r.name) || e9.addSuggestion(new $(r.name, "true"));
}
function Mc(e9, t) {
  for (let r of t.fields) r.isRelation && !e9.hasField(r.name) && e9.addSuggestion(new $(r.name, "true"));
}
function Dc(e9, t) {
  for (let r of t.fields) !e9.hasField(r.name) && !r.isRelation && e9.addSuggestion(new $(r.name, "true"));
}
function Nc(e9, t) {
  for (let r of t) e9.hasField(r.name) || e9.addSuggestion(new $(r.name, r.typeNames.join(" | ")));
}
function Zi(e9, t) {
  var _a4, _b2, _c4, _d3;
  let [r, n] = Me(e9), i = (_a4 = t.arguments.getDeepSubSelectionValue(r)) == null ? void 0 : _a4.asObject();
  if (!i) return { parentKind: "unknown", fieldName: n };
  let o = (_b2 = i.getFieldValue("select")) == null ? void 0 : _b2.asObject(), s = (_c4 = i.getFieldValue("include")) == null ? void 0 : _c4.asObject(), a = (_d3 = i.getFieldValue("omit")) == null ? void 0 : _d3.asObject(), l = o == null ? void 0 : o.getField(n);
  return o && l ? { parentKind: "select", parent: o, field: l, fieldName: n } : (l = s == null ? void 0 : s.getField(n), s && l ? { parentKind: "include", field: l, parent: s, fieldName: n } : (l = a == null ? void 0 : a.getField(n), a && l ? { parentKind: "omit", field: l, parent: a, fieldName: n } : { parentKind: "unknown", fieldName: n }));
}
function Yi(e9, t) {
  if (t.kind === "object") for (let r of t.fields) e9.hasField(r.name) || e9.addSuggestion(new $(r.name, r.typeNames.join(" | ")));
}
function Me(e9) {
  let t = [...e9], r = t.pop();
  if (!r) throw new Error("unexpected empty path");
  return [t, r];
}
function ut({ green: e9, enabled: t }) {
  return "Available options are " + (t ? `listed in ${e9("green")}` : "marked with ?") + ".";
}
function Yt(e9, t) {
  if (t.length === 1) return t[0];
  let r = [...t], n = r.pop();
  return `${r.join(", ")} ${e9} ${n}`;
}
var _c = 3;
function Lc(e9, t) {
  let r = 1 / 0, n;
  for (let i of t) {
    let o = (0, Wi.default)(e9, i);
    o > _c || o < r && (r = o, n = i);
  }
  return n;
}
var eo = dist;
var pt = class {
  constructor(t, r, n, i, o) {
    __publicField(this, "modelName");
    __publicField(this, "name");
    __publicField(this, "typeName");
    __publicField(this, "isList");
    __publicField(this, "isEnum");
    this.modelName = t, this.name = r, this.typeName = n, this.isList = i, this.isEnum = o;
  }
  _toGraphQLInputType() {
    let t = this.isList ? "List" : "", r = this.isEnum ? "Enum" : "";
    return `${t}${r}${this.typeName}FieldRefInput<${this.modelName}>`;
  }
};
function De(e9) {
  return e9 instanceof pt;
}
var Xi = ": ", Xt = class {
  constructor(t, r) {
    __publicField(this, "hasError", false);
    this.name = t;
    this.value = r;
  }
  markAsError() {
    this.hasError = true;
  }
  getPrintWidth() {
    return this.name.length + this.value.getPrintWidth() + Xi.length;
  }
  write(t) {
    let r = new W(this.name);
    this.hasError && r.underline().setColor(t.context.colors.red), t.write(r).write(Xi).write(this.value);
  }
};
var rn = class {
  constructor(t) {
    __publicField(this, "arguments");
    __publicField(this, "errorMessages", []);
    this.arguments = t;
  }
  write(t) {
    t.write(this.arguments);
  }
  addErrorMessage(t) {
    this.errorMessages.push(t);
  }
  renderAllMessages(t) {
    return this.errorMessages.map((r) => r(t)).join(`
`);
  }
};
function Ne(e9) {
  return new rn(to(e9));
}
function to(e9) {
  let t = new Fe();
  for (let [r, n] of Object.entries(e9)) {
    let i = new Xt(r, ro(n));
    t.addField(i);
  }
  return t;
}
function ro(e9) {
  if (typeof e9 == "string") return new k(JSON.stringify(e9));
  if (typeof e9 == "number" || typeof e9 == "boolean") return new k(String(e9));
  if (typeof e9 == "bigint") return new k(`${e9}n`);
  if (e9 === null) return new k("null");
  if (e9 === void 0) return new k("undefined");
  if (Ce(e9)) return new k(`new Prisma.Decimal("${e9.toFixed()}")`);
  if (e9 instanceof Uint8Array) return Buffer.isBuffer(e9) ? new k(`Buffer.alloc(${e9.byteLength})`) : new k(`new Uint8Array(${e9.byteLength})`);
  if (e9 instanceof Date) {
    let t = Qt(e9) ? e9.toISOString() : "Invalid Date";
    return new k(`new Date("${t}")`);
  }
  return e9 instanceof eo.ObjectEnumValue ? new k(`Prisma.${e9._getName()}`) : De(e9) ? new k(`prisma.${ie(e9.modelName)}.$fields.${e9.name}`) : Array.isArray(e9) ? $c(e9) : typeof e9 == "object" ? to(e9) : new k(Object.prototype.toString.call(e9));
}
function $c(e9) {
  let t = new Ie();
  for (let r of e9) t.addItem(ro(r));
  return t;
}
function er(e9, t) {
  let r = t === "pretty" ? Ji : Zt, n = e9.renderAllMessages(r), i = new ke(0, { colors: r }).write(e9).toString();
  return { message: n, args: i };
}
function tr({ args: e9, errors: t, errorFormat: r, callsite: n, originalMethod: i, clientVersion: o, globalOmit: s }) {
  let a = Ne(e9);
  for (let p of t) Gt(p, a, s);
  let { message: l, args: c } = er(a, r), u = Wt({ message: l, callsite: n, originalMethod: i, showColors: r === "pretty", callArguments: c });
  throw new no.PrismaClientValidationError(u, { clientVersion: o });
}
function G(e9) {
  return e9.replace(/^./, (t) => t.toLowerCase());
}
function oo(e9, t, r) {
  let n = G(r);
  return !t.result || !(t.result.$allModels || t.result[n]) ? e9 : qc({ ...e9, ...io(t.name, e9, t.result.$allModels), ...io(t.name, e9, t.result[n]) });
}
function qc(e9) {
  let t = new J(), r = (n, i) => t.getOrCreate(n, () => i.has(n) ? [n] : (i.add(n), e9[n] ? e9[n].needs.flatMap((o) => r(o, i)) : [n]));
  return Bt(e9, (n) => ({ ...n, needs: r(n.name, /* @__PURE__ */ new Set()) }));
}
function io(e9, t, r) {
  return r ? Bt(r, ({ needs: n, compute: i }, o) => ({ name: o, needs: n ? Object.keys(n).filter((s) => n[s]) : [], compute: Vc(t, o, i) })) : {};
}
function Vc(e9, t, r) {
  var _a4;
  let n = (_a4 = e9 == null ? void 0 : e9[t]) == null ? void 0 : _a4.compute;
  return n ? (i) => r({ ...i, [t]: n(i) }) : r;
}
function so(e9, t) {
  if (!t) return e9;
  let r = { ...e9 };
  for (let n of Object.values(t)) if (e9[n.name]) for (let i of n.needs) r[i] = true;
  return r;
}
function ao(e9, t) {
  if (!t) return e9;
  let r = { ...e9 };
  for (let n of Object.values(t)) if (!e9[n.name]) for (let i of n.needs) delete r[i];
  return r;
}
var rr = class {
  constructor(t, r) {
    __publicField(this, "computedFieldsCache", new J());
    __publicField(this, "modelExtensionsCache", new J());
    __publicField(this, "queryCallbacksCache", new J());
    __publicField(this, "clientExtensions", ze(() => {
      var _a4, _b2;
      return this.extension.client ? { ...(_a4 = this.previous) == null ? void 0 : _a4.getAllClientExtensions(), ...this.extension.client } : (_b2 = this.previous) == null ? void 0 : _b2.getAllClientExtensions();
    }));
    __publicField(this, "batchCallbacks", ze(() => {
      var _a4, _b2;
      let t = ((_a4 = this.previous) == null ? void 0 : _a4.getAllBatchQueryCallbacks()) ?? [], r = (_b2 = this.extension.query) == null ? void 0 : _b2.$__internalBatch;
      return r ? t.concat(r) : t;
    }));
    this.extension = t;
    this.previous = r;
  }
  getAllComputedFields(t) {
    return this.computedFieldsCache.getOrCreate(t, () => {
      var _a4;
      return oo((_a4 = this.previous) == null ? void 0 : _a4.getAllComputedFields(t), this.extension, t);
    });
  }
  getAllClientExtensions() {
    return this.clientExtensions.get();
  }
  getAllModelExtensions(t) {
    return this.modelExtensionsCache.getOrCreate(t, () => {
      var _a4, _b2;
      let r = G(t);
      return !this.extension.model || !(this.extension.model[r] || this.extension.model.$allModels) ? (_a4 = this.previous) == null ? void 0 : _a4.getAllModelExtensions(t) : { ...(_b2 = this.previous) == null ? void 0 : _b2.getAllModelExtensions(t), ...this.extension.model.$allModels, ...this.extension.model[r] };
    });
  }
  getAllQueryCallbacks(t, r) {
    return this.queryCallbacksCache.getOrCreate(`${t}:${r}`, () => {
      var _a4;
      let n = ((_a4 = this.previous) == null ? void 0 : _a4.getAllQueryCallbacks(t, r)) ?? [], i = [], o = this.extension.query;
      return !o || !(o[t] || o.$allModels || o[r] || o.$allOperations) ? n : (o[t] !== void 0 && (o[t][r] !== void 0 && i.push(o[t][r]), o[t].$allOperations !== void 0 && i.push(o[t].$allOperations)), t !== "$none" && o.$allModels !== void 0 && (o.$allModels[r] !== void 0 && i.push(o.$allModels[r]), o.$allModels.$allOperations !== void 0 && i.push(o.$allModels.$allOperations)), o[r] !== void 0 && i.push(o[r]), o.$allOperations !== void 0 && i.push(o.$allOperations), n.concat(i));
    });
  }
  getAllBatchQueryCallbacks() {
    return this.batchCallbacks.get();
  }
}, _e = class e5 {
  constructor(t) {
    this.head = t;
  }
  static empty() {
    return new e5();
  }
  static single(t) {
    return new e5(new rr(t));
  }
  isEmpty() {
    return this.head === void 0;
  }
  append(t) {
    return new e5(new rr(t, this.head));
  }
  getAllComputedFields(t) {
    var _a4;
    return (_a4 = this.head) == null ? void 0 : _a4.getAllComputedFields(t);
  }
  getAllClientExtensions() {
    var _a4;
    return (_a4 = this.head) == null ? void 0 : _a4.getAllClientExtensions();
  }
  getAllModelExtensions(t) {
    var _a4;
    return (_a4 = this.head) == null ? void 0 : _a4.getAllModelExtensions(t);
  }
  getAllQueryCallbacks(t, r) {
    var _a4;
    return ((_a4 = this.head) == null ? void 0 : _a4.getAllQueryCallbacks(t, r)) ?? [];
  }
  getAllBatchQueryCallbacks() {
    var _a4;
    return ((_a4 = this.head) == null ? void 0 : _a4.getAllBatchQueryCallbacks()) ?? [];
  }
};
var nr = class {
  constructor(t) {
    this.name = t;
  }
};
function lo(e9) {
  return e9 instanceof nr;
}
function co(e9) {
  return new nr(e9);
}
var uo = Symbol(), dt = class {
  constructor(t) {
    if (t !== uo) throw new Error("Skip instance can not be constructed directly");
  }
  ifUndefined(t) {
    return t === void 0 ? ir : t;
  }
}, ir = new dt(uo);
function K(e9) {
  return e9 instanceof dt;
}
var Uc = { findUnique: "findUnique", findUniqueOrThrow: "findUniqueOrThrow", findFirst: "findFirst", findFirstOrThrow: "findFirstOrThrow", findMany: "findMany", count: "aggregate", create: "createOne", createMany: "createMany", createManyAndReturn: "createManyAndReturn", update: "updateOne", updateMany: "updateMany", updateManyAndReturn: "updateManyAndReturn", upsert: "upsertOne", delete: "deleteOne", deleteMany: "deleteMany", executeRaw: "executeRaw", queryRaw: "queryRaw", aggregate: "aggregate", groupBy: "groupBy", runCommandRaw: "runCommandRaw", findRaw: "findRaw", aggregateRaw: "aggregateRaw" }, po = "explicitly `undefined` values are not allowed";
function or({ modelName: e9, action: t, args: r, runtimeDataModel: n, extensions: i = _e.empty(), callsite: o, clientMethod: s, errorFormat: a, clientVersion: l, previewFeatures: c, globalOmit: u }) {
  let p = new nn({ runtimeDataModel: n, modelName: e9, action: t, rootArgs: r, callsite: o, extensions: i, selectionPath: [], argumentPath: [], originalMethod: s, errorFormat: a, clientVersion: l, previewFeatures: c, globalOmit: u });
  return { modelName: e9, action: Uc[t], query: mt(r, p) };
}
function mt({ select: e9, include: t, ...r } = {}, n) {
  let i = r.omit;
  return delete r.omit, { arguments: fo(r, n), selection: jc(e9, t, i, n) };
}
function jc(e9, t, r, n) {
  return e9 ? (t ? n.throwValidationError({ kind: "MutuallyExclusiveFields", firstField: "include", secondField: "select", selectionPath: n.getSelectionPath() }) : r && n.throwValidationError({ kind: "MutuallyExclusiveFields", firstField: "omit", secondField: "select", selectionPath: n.getSelectionPath() }), Jc(e9, n)) : Bc(n, t, r);
}
function Bc(e9, t, r) {
  let n = {};
  return e9.modelOrType && !e9.isRawAction() && (n.$composites = true, n.$scalars = true), t && Qc(n, t, e9), Hc(n, r, e9), n;
}
function Qc(e9, t, r) {
  for (let [n, i] of Object.entries(t)) {
    if (K(i)) continue;
    let o = r.nestSelection(n);
    if (on(i, o), i === false || i === void 0) {
      e9[n] = false;
      continue;
    }
    let s = r.findField(n);
    if (s && s.kind !== "object" && r.throwValidationError({ kind: "IncludeOnScalar", selectionPath: r.getSelectionPath().concat(n), outputType: r.getOutputTypeDescription() }), s) {
      e9[n] = mt(i === true ? {} : i, o);
      continue;
    }
    if (i === true) {
      e9[n] = true;
      continue;
    }
    e9[n] = mt(i, o);
  }
}
function Hc(e9, t, r) {
  let n = r.getComputedFields(), i = { ...r.getGlobalOmit(), ...t }, o = ao(i, n);
  for (let [s, a] of Object.entries(o)) {
    if (K(a)) continue;
    on(a, r.nestSelection(s));
    let l = r.findField(s);
    (n == null ? void 0 : n[s]) && !l || (e9[s] = !a);
  }
}
function Jc(e9, t) {
  let r = {}, n = t.getComputedFields(), i = so(e9, n);
  for (let [o, s] of Object.entries(i)) {
    if (K(s)) continue;
    let a = t.nestSelection(o);
    on(s, a);
    let l = t.findField(o);
    if (!((n == null ? void 0 : n[o]) && !l)) {
      if (s === false || s === void 0 || K(s)) {
        r[o] = false;
        continue;
      }
      if (s === true) {
        (l == null ? void 0 : l.kind) === "object" ? r[o] = mt({}, a) : r[o] = true;
        continue;
      }
      r[o] = mt(s, a);
    }
  }
  return r;
}
function mo(e9, t) {
  if (e9 === null) return null;
  if (typeof e9 == "string" || typeof e9 == "number" || typeof e9 == "boolean") return e9;
  if (typeof e9 == "bigint") return { $type: "BigInt", value: String(e9) };
  if (ve(e9)) {
    if (Qt(e9)) return { $type: "DateTime", value: e9.toISOString() };
    t.throwValidationError({ kind: "InvalidArgumentValue", selectionPath: t.getSelectionPath(), argumentPath: t.getArgumentPath(), argument: { name: t.getArgumentName(), typeNames: ["Date"] }, underlyingError: "Provided Date object is invalid" });
  }
  if (lo(e9)) return { $type: "Param", value: e9.name };
  if (De(e9)) return { $type: "FieldRef", value: { _ref: e9.name, _container: e9.modelName } };
  if (Array.isArray(e9)) return Wc(e9, t);
  if (ArrayBuffer.isView(e9)) {
    let { buffer: r, byteOffset: n, byteLength: i } = e9;
    return { $type: "Bytes", value: Buffer.from(r, n, i).toString("base64") };
  }
  if (Gc(e9)) return e9.values;
  if (Ce(e9)) return { $type: "Decimal", value: e9.toFixed() };
  if (e9 instanceof se.ObjectEnumValue) {
    if (!(0, se.isDbNull)(e9) && !(0, se.isJsonNull)(e9) && !(0, se.isAnyNull)(e9)) throw new Error("Invalid ObjectEnumValue");
    return { $type: "Enum", value: e9._getName() };
  }
  if (Kc(e9)) return e9.toJSON();
  if (typeof e9 == "object") return fo(e9, t);
  t.throwValidationError({ kind: "InvalidArgumentValue", selectionPath: t.getSelectionPath(), argumentPath: t.getArgumentPath(), argument: { name: t.getArgumentName(), typeNames: [] }, underlyingError: `We could not serialize ${Object.prototype.toString.call(e9)} value. Serialize the object to JSON or implement a ".toJSON()" method on it` });
}
function fo(e9, t) {
  if (e9.$type) return { $type: "Raw", value: e9 };
  let r = {};
  for (let n in e9) {
    let i = e9[n], o = t.nestArgument(n);
    K(i) || (i !== void 0 ? r[n] = mo(i, o) : t.isPreviewFeatureOn("strictUndefinedChecks") && t.throwValidationError({ kind: "InvalidArgumentValue", argumentPath: o.getArgumentPath(), selectionPath: t.getSelectionPath(), argument: { name: t.getArgumentName(), typeNames: [] }, underlyingError: po }));
  }
  return r;
}
function Wc(e9, t) {
  let r = [];
  for (let n = 0; n < e9.length; n++) {
    let i = t.nestArgument(String(n)), o = e9[n];
    if (o === void 0 || K(o)) {
      let s = o === void 0 ? "undefined" : "Prisma.skip";
      t.throwValidationError({ kind: "InvalidArgumentValue", selectionPath: i.getSelectionPath(), argumentPath: i.getArgumentPath(), argument: { name: `${t.getArgumentName()}[${n}]`, typeNames: [] }, underlyingError: `Can not use \`${s}\` value within array. Use \`null\` or filter out \`${s}\` values` });
    }
    r.push(mo(o, i));
  }
  return r;
}
function Gc(e9) {
  return typeof e9 == "object" && e9 !== null && e9.__prismaRawParameters__ === true;
}
function Kc(e9) {
  return typeof e9 == "object" && e9 !== null && typeof e9.toJSON == "function";
}
function on(e9, t) {
  e9 === void 0 && t.isPreviewFeatureOn("strictUndefinedChecks") && t.throwValidationError({ kind: "InvalidSelectionValue", selectionPath: t.getSelectionPath(), underlyingError: po });
}
var nn = class e6 {
  constructor(t) {
    __publicField(this, "modelOrType");
    this.params = t;
    this.params.modelName && (this.modelOrType = this.params.runtimeDataModel.models[this.params.modelName] ?? this.params.runtimeDataModel.types[this.params.modelName]);
  }
  throwValidationError(t) {
    tr({ errors: [t], originalMethod: this.params.originalMethod, args: this.params.rootArgs ?? {}, callsite: this.params.callsite, errorFormat: this.params.errorFormat, clientVersion: this.params.clientVersion, globalOmit: this.params.globalOmit });
  }
  getSelectionPath() {
    return this.params.selectionPath;
  }
  getArgumentPath() {
    return this.params.argumentPath;
  }
  getArgumentName() {
    return this.params.argumentPath[this.params.argumentPath.length - 1];
  }
  getOutputTypeDescription() {
    if (!(!this.params.modelName || !this.modelOrType)) return { name: this.params.modelName, fields: this.modelOrType.fields.map((t) => ({ name: t.name, typeName: "boolean", isRelation: t.kind === "object" })) };
  }
  isRawAction() {
    return ["executeRaw", "queryRaw", "runCommandRaw", "findRaw", "aggregateRaw"].includes(this.params.action);
  }
  isPreviewFeatureOn(t) {
    return this.params.previewFeatures.includes(t);
  }
  getComputedFields() {
    if (this.params.modelName) return this.params.extensions.getAllComputedFields(this.params.modelName);
  }
  findField(t) {
    var _a4;
    return (_a4 = this.modelOrType) == null ? void 0 : _a4.fields.find((r) => r.name === t);
  }
  nestSelection(t) {
    let r = this.findField(t), n = (r == null ? void 0 : r.kind) === "object" ? r.type : void 0;
    return new e6({ ...this.params, modelName: n, selectionPath: this.params.selectionPath.concat(t) });
  }
  getGlobalOmit() {
    var _a4;
    return this.params.modelName && this.shouldApplyGlobalOmit() ? ((_a4 = this.params.globalOmit) == null ? void 0 : _a4[ie(this.params.modelName)]) ?? {} : {};
  }
  shouldApplyGlobalOmit() {
    switch (this.params.action) {
      case "findFirst":
      case "findFirstOrThrow":
      case "findUniqueOrThrow":
      case "findMany":
      case "upsert":
      case "findUnique":
      case "createManyAndReturn":
      case "create":
      case "update":
      case "updateManyAndReturn":
      case "delete":
        return true;
      case "executeRaw":
      case "aggregateRaw":
      case "runCommandRaw":
      case "findRaw":
      case "createMany":
      case "deleteMany":
      case "groupBy":
      case "updateMany":
      case "count":
      case "aggregate":
      case "queryRaw":
        return false;
      default:
        X(this.params.action, "Unknown action");
    }
  }
  nestArgument(t) {
    return new e6({ ...this.params, argumentPath: this.params.argumentPath.concat(t) });
  }
};
function go(e9, t) {
  let r = ze(() => zc(t));
  Object.defineProperty(e9, "dmmf", { get: () => r.get() });
}
function zc(e9) {
  return { datamodel: { models: sn(e9.models), enums: sn(e9.enums), types: sn(e9.types) } };
}
function sn(e9) {
  return Object.entries(e9).map(([t, r]) => ({ name: t, ...r }));
}
var an = /* @__PURE__ */ new WeakMap(), sr = "$$PrismaTypedSql", ft = class {
  constructor(t, r) {
    an.set(this, { sql: t, values: r }), Object.defineProperty(this, sr, { value: sr });
  }
  get sql() {
    return an.get(this).sql;
  }
  get values() {
    return an.get(this).values;
  }
};
function yo(e9) {
  return (...t) => new ft(e9, t);
}
function ar(e9) {
  return e9 != null && e9[sr] === sr;
}
var pl = dist;
var dl = require$$4$1, ml = require$$5;
function gt(e9) {
  return { getKeys() {
    return Object.keys(e9);
  }, getPropertyValue(t) {
    return e9[t];
  } };
}
function N(e9, t) {
  return { getKeys() {
    return [e9];
  }, getPropertyValue() {
    return t();
  } };
}
function fe(e9) {
  let t = new J();
  return { getKeys() {
    return e9.getKeys();
  }, getPropertyValue(r) {
    return t.getOrCreate(r, () => e9.getPropertyValue(r));
  }, getPropertyDescriptor(r) {
    var _a4;
    return (_a4 = e9.getPropertyDescriptor) == null ? void 0 : _a4.call(e9, r);
  } };
}
var lr = { enumerable: true, configurable: true, writable: true };
function cr(e9) {
  let t = new Set(e9);
  return { getPrototypeOf: () => Object.prototype, getOwnPropertyDescriptor: () => lr, has: (r, n) => t.has(n), set: (r, n, i) => t.add(n) && Reflect.set(r, n, i), ownKeys: () => [...t] };
}
var ho = Symbol.for("nodejs.util.inspect.custom");
function Q(e9, t) {
  let r = Zc(t), n = /* @__PURE__ */ new Set(), i = new Proxy(e9, { get(o, s) {
    if (n.has(s)) return o[s];
    let a = r.get(s);
    return a ? a.getPropertyValue(s) : o[s];
  }, has(o, s) {
    var _a4;
    if (n.has(s)) return true;
    let a = r.get(s);
    return a ? ((_a4 = a.has) == null ? void 0 : _a4.call(a, s)) ?? true : Reflect.has(o, s);
  }, ownKeys(o) {
    let s = wo(Reflect.ownKeys(o), r), a = wo(Array.from(r.keys()), r);
    return [.../* @__PURE__ */ new Set([...s, ...a, ...n])];
  }, set(o, s, a) {
    var _a4, _b2, _c4;
    return ((_c4 = (_b2 = (_a4 = r.get(s)) == null ? void 0 : _a4.getPropertyDescriptor) == null ? void 0 : _b2.call(_a4, s)) == null ? void 0 : _c4.writable) === false ? false : (n.add(s), Reflect.set(o, s, a));
  }, getOwnPropertyDescriptor(o, s) {
    let a = Reflect.getOwnPropertyDescriptor(o, s);
    if (a && !a.configurable) return a;
    let l = r.get(s);
    return l ? l.getPropertyDescriptor ? { ...lr, ...l == null ? void 0 : l.getPropertyDescriptor(s) } : lr : a;
  }, defineProperty(o, s, a) {
    return n.add(s), Reflect.defineProperty(o, s, a);
  }, getPrototypeOf: () => Object.prototype });
  return i[ho] = function() {
    let o = { ...this };
    return delete o[ho], o;
  }, i;
}
function Zc(e9) {
  let t = /* @__PURE__ */ new Map();
  for (let r of e9) {
    let n = r.getKeys();
    for (let i of n) t.set(i, r);
  }
  return t;
}
function wo(e9, t) {
  return e9.filter((r) => {
    var _a4, _b2;
    return ((_b2 = (_a4 = t.get(r)) == null ? void 0 : _a4.has) == null ? void 0 : _b2.call(_a4, r)) ?? true;
  });
}
function Le(e9) {
  return { getKeys() {
    return e9;
  }, has() {
    return false;
  }, getPropertyValue() {
  } };
}
function xo(e9) {
  if (e9 === void 0) return "";
  let t = Ne(e9);
  return new ke(0, { colors: Zt }).write(t).toString();
}
var yt = "<unknown>";
function bo(e9) {
  var t = e9.split(`
`);
  return t.reduce(function(r, n) {
    var i = eu(n) || ru(n) || ou(n) || cu(n) || au(n);
    return i && r.push(i), r;
  }, []);
}
var Yc = /^\s*at (.*?) ?\(((?:file|https?|blob|chrome-extension|native|eval|webpack|rsc|<anonymous>|\/|[a-z]:\\|\\\\).*?)(?::(\d+))?(?::(\d+))?\)?\s*$/i, Xc = /\((\S*)(?::(\d+))(?::(\d+))\)/;
function eu(e9) {
  var t = Yc.exec(e9);
  if (!t) return null;
  var r = t[2] && t[2].indexOf("native") === 0, n = t[2] && t[2].indexOf("eval") === 0, i = Xc.exec(t[2]);
  return n && i != null && (t[2] = i[1], t[3] = i[2], t[4] = i[3]), { file: r ? null : t[2], methodName: t[1] || yt, arguments: r ? [t[2]] : [], lineNumber: t[3] ? +t[3] : null, column: t[4] ? +t[4] : null };
}
var tu = /^\s*at (?:((?:\[object object\])?.+) )?\(?((?:file|ms-appx|https?|webpack|rsc|blob):.*?):(\d+)(?::(\d+))?\)?\s*$/i;
function ru(e9) {
  var t = tu.exec(e9);
  return t ? { file: t[2], methodName: t[1] || yt, arguments: [], lineNumber: +t[3], column: t[4] ? +t[4] : null } : null;
}
var nu = /^\s*(.*?)(?:\((.*?)\))?(?:^|@)((?:file|https?|blob|chrome|webpack|rsc|resource|\[native).*?|[^@]*bundle)(?::(\d+))?(?::(\d+))?\s*$/i, iu = /(\S+) line (\d+)(?: > eval line \d+)* > eval/i;
function ou(e9) {
  var t = nu.exec(e9);
  if (!t) return null;
  var r = t[3] && t[3].indexOf(" > eval") > -1, n = iu.exec(t[3]);
  return r && n != null && (t[3] = n[1], t[4] = n[2], t[5] = null), { file: t[3], methodName: t[1] || yt, arguments: t[2] ? t[2].split(",") : [], lineNumber: t[4] ? +t[4] : null, column: t[5] ? +t[5] : null };
}
var su = /^\s*(?:([^@]*)(?:\((.*?)\))?@)?(\S.*?):(\d+)(?::(\d+))?\s*$/i;
function au(e9) {
  var t = su.exec(e9);
  return t ? { file: t[3], methodName: t[1] || yt, arguments: [], lineNumber: +t[4], column: t[5] ? +t[5] : null } : null;
}
var lu = /^\s*at (?:((?:\[object object\])?[^\\/]+(?: \[as \S+\])?) )?\(?(.*?):(\d+)(?::(\d+))?\)?\s*$/i;
function cu(e9) {
  var t = lu.exec(e9);
  return t ? { file: t[2], methodName: t[1] || yt, arguments: [], lineNumber: +t[3], column: t[4] ? +t[4] : null } : null;
}
var ln = class {
  getLocation() {
    return null;
  }
}, cn = class {
  constructor() {
    __publicField(this, "_error");
    this._error = new Error();
  }
  getLocation() {
    let t = this._error.stack;
    if (!t) return null;
    let n = bo(t).find((i) => {
      if (!i.file) return false;
      let o = zr(i.file);
      return o !== "<anonymous>" && !o.includes("@prisma") && !o.includes("/packages/client/src/runtime/") && !o.endsWith("/runtime/client.js") && !o.startsWith("internal/") && !i.methodName.includes("new ") && !i.methodName.includes("getCallSite") && !i.methodName.includes("Proxy.") && i.methodName.split(".").length < 4;
    });
    return !n || !n.file ? null : { fileName: n.file, lineNumber: n.lineNumber, columnNumber: n.column };
  }
};
function ae(e9) {
  return e9 === "minimal" ? typeof $EnabledCallSite == "function" && e9 !== "minimal" ? new $EnabledCallSite() : new ln() : new cn();
}
var Eo = { _avg: true, _count: true, _sum: true, _min: true, _max: true };
function $e(e9 = {}) {
  let t = pu(e9);
  return Object.entries(t).reduce((n, [i, o]) => (Eo[i] !== void 0 ? n.select[i] = { select: o } : n[i] = o, n), { select: {} });
}
function pu(e9 = {}) {
  return typeof e9._count == "boolean" ? { ...e9, _count: { _all: e9._count } } : e9;
}
function ur(e9 = {}) {
  return (t) => (typeof e9._count == "boolean" && (t._count = t._count._all), t);
}
function To(e9, t) {
  let r = ur(e9);
  return t({ action: "aggregate", unpacker: r, argsMapper: $e })(e9);
}
function du(e9 = {}) {
  let { select: t, ...r } = e9;
  return typeof t == "object" ? $e({ ...r, _count: t }) : $e({ ...r, _count: { _all: true } });
}
function mu(e9 = {}) {
  return typeof e9.select == "object" ? (t) => ur(e9)(t)._count : (t) => ur(e9)(t)._count._all;
}
function Po(e9, t) {
  return t({ action: "count", unpacker: mu(e9), argsMapper: du })(e9);
}
function fu(e9 = {}) {
  let t = $e(e9);
  if (Array.isArray(t.by)) for (let r of t.by) typeof r == "string" && (t.select[r] = true);
  else typeof t.by == "string" && (t.select[t.by] = true);
  return t;
}
function gu(e9 = {}) {
  return (t) => (typeof (e9 == null ? void 0 : e9._count) == "boolean" && t.forEach((r) => {
    r._count = r._count._all;
  }), t);
}
function Ao(e9, t) {
  return t({ action: "groupBy", unpacker: gu(e9), argsMapper: fu })(e9);
}
function So(e9, t, r) {
  if (t === "aggregate") return (n) => To(n, r);
  if (t === "count") return (n) => Po(n, r);
  if (t === "groupBy") return (n) => Ao(n, r);
}
function vo(e9, t) {
  let r = t.fields.filter((i) => !i.relationName), n = ui(r, "name");
  return new Proxy({}, { get(i, o) {
    if (o in i || typeof o == "symbol") return i[o];
    let s = n[o];
    if (s) return new pt(e9, o, s.type, s.isList, s.kind === "enum");
  }, ...cr(Object.keys(n)) });
}
var Co = (e9) => Array.isArray(e9) ? e9 : e9.split("."), un = (e9, t) => Co(t).reduce((r, n) => r && r[n], e9), Ro = (e9, t, r) => Co(t).reduceRight((n, i, o, s) => Object.assign({}, un(e9, s.slice(0, o)), { [i]: n }), r);
function yu(e9, t) {
  return e9 === void 0 || t === void 0 ? [] : [...t, "select", e9];
}
function hu(e9, t, r) {
  return t === void 0 ? e9 ?? {} : Ro(t, r, e9 || true);
}
function pn(e9, t, r, n, i, o) {
  let a = e9._runtimeDataModel.models[t].fields.reduce((l, c) => ({ ...l, [c.name]: c }), {});
  return (l) => {
    let c = ae(e9._errorFormat), u = yu(n, i), p = hu(l, o, u), y = r({ dataPath: u, callsite: c })(p), h = wu(e9, t);
    return new Proxy(y, { get(g, E) {
      if (!h.includes(E)) return g[E];
      let re2 = [a[E].type, r, E], R = [u, p];
      return pn(e9, ...re2, ...R);
    }, ...cr([...h, ...Object.getOwnPropertyNames(y)]) });
  };
}
function wu(e9, t) {
  return e9._runtimeDataModel.models[t].fields.filter((r) => r.kind === "object").map((r) => r.name);
}
var xu = ["findUnique", "findUniqueOrThrow", "findFirst", "findFirstOrThrow", "create", "update", "upsert", "delete"], bu = ["aggregate", "count", "groupBy"];
function dn(e9, t) {
  let r = e9._extensions.getAllModelExtensions(t) ?? {}, n = [Eu(e9, t), Pu(e9, t), gt(r), N("name", () => t), N("$name", () => t), N("$parent", () => e9._appliedParent)];
  return Q({}, n);
}
function Eu(e9, t) {
  let r = G(t), n = Object.keys(Re).concat("count");
  return { getKeys() {
    return n;
  }, getPropertyValue(i) {
    let o = i, s = (a) => (l) => {
      let c = ae(e9._errorFormat);
      return e9._createPrismaPromise((u) => {
        let p = { args: l, dataPath: [], action: o, model: t, clientMethod: `${r}.${i}`, jsModelName: r, transaction: u, callsite: c };
        return e9._request({ ...p, ...a });
      }, { action: o, args: l, model: t });
    };
    return xu.includes(o) ? pn(e9, t, s) : Tu(i) ? So(e9, i, s) : s({});
  } };
}
function Tu(e9) {
  return bu.includes(e9);
}
function Pu(e9, t) {
  return fe(N("fields", () => {
    let r = e9._runtimeDataModel.models[t];
    return vo(t, r);
  }));
}
function ko(e9) {
  return e9.replace(/^./, (t) => t.toUpperCase());
}
var mn = Symbol();
function ht(e9) {
  let t = [Au(e9), Su(e9), N(mn, () => e9), N("$parent", () => e9._appliedParent)], r = e9._extensions.getAllClientExtensions();
  return r && t.push(gt(r)), Q(e9, t);
}
function Au(e9) {
  let t = Object.getPrototypeOf(e9._originalClient), r = [...new Set(Object.getOwnPropertyNames(t))];
  return { getKeys() {
    return r;
  }, getPropertyValue(n) {
    return e9[n];
  } };
}
function Su(e9) {
  let t = Object.keys(e9._runtimeDataModel.models), r = t.map(G), n = [...new Set(t.concat(r))];
  return fe({ getKeys() {
    return n;
  }, getPropertyValue(i) {
    let o = ko(i);
    if (e9._runtimeDataModel.models[o] !== void 0) return dn(e9, o);
    if (e9._runtimeDataModel.models[i] !== void 0) return dn(e9, i);
  }, getPropertyDescriptor(i) {
    if (!r.includes(i)) return { enumerable: false };
  } });
}
function Oo(e9) {
  return e9[mn] ? e9[mn] : e9;
}
function Io(e9) {
  if (typeof e9 == "function") return e9(this);
  let t = Object.create(this._originalClient, { _extensions: { value: this._extensions.append(e9) }, _appliedParent: { value: this, configurable: true }, $on: { value: void 0 } });
  return ht(t);
}
function Fo({ result: e9, modelName: t, select: r, omit: n, extensions: i }) {
  let o = i.getAllComputedFields(t);
  if (!o) return e9;
  let s = [], a = [];
  for (let l of Object.values(o)) {
    if (n) {
      if (n[l.name]) continue;
      let c = l.needs.filter((u) => n[u]);
      c.length > 0 && a.push(Le(c));
    } else if (r) {
      if (!r[l.name]) continue;
      let c = l.needs.filter((u) => !r[u]);
      c.length > 0 && a.push(Le(c));
    }
    vu(e9, l.needs) && s.push(Cu(l, Q(e9, s)));
  }
  return s.length > 0 || a.length > 0 ? Q(e9, [...s, ...a]) : e9;
}
function vu(e9, t) {
  return t.every((r) => Zr(e9, r));
}
function Cu(e9, t) {
  return fe(N(e9.name, () => e9.compute(t)));
}
function pr({ visitor: e9, result: t, args: r, runtimeDataModel: n, modelName: i }) {
  if (Array.isArray(t)) {
    for (let s = 0; s < t.length; s++) t[s] = pr({ result: t[s], args: r, modelName: i, runtimeDataModel: n, visitor: e9 });
    return t;
  }
  let o = e9(t, i, r) ?? t;
  return r.include && Mo({ includeOrSelect: r.include, result: o, parentModelName: i, runtimeDataModel: n, visitor: e9 }), r.select && Mo({ includeOrSelect: r.select, result: o, parentModelName: i, runtimeDataModel: n, visitor: e9 }), o;
}
function Mo({ includeOrSelect: e9, result: t, parentModelName: r, runtimeDataModel: n, visitor: i }) {
  for (let [o, s] of Object.entries(e9)) {
    if (!s || t[o] == null || K(s)) continue;
    let l = n.models[r].fields.find((u) => u.name === o);
    if (!l || l.kind !== "object" || !l.relationName) continue;
    let c = typeof s == "object" ? s : {};
    t[o] = pr({ visitor: i, result: t[o], args: c, modelName: l.type, runtimeDataModel: n });
  }
}
function Do({ result: e9, modelName: t, args: r, extensions: n, runtimeDataModel: i, globalOmit: o }) {
  return n.isEmpty() || e9 == null || typeof e9 != "object" || !i.models[t] ? e9 : pr({ result: e9, args: r ?? {}, modelName: t, runtimeDataModel: i, visitor: (a, l, c) => {
    let u = G(l);
    return Fo({ result: a, modelName: u, select: c.select, omit: c.select ? void 0 : { ...o == null ? void 0 : o[u], ...c.omit }, extensions: n });
  } });
}
var ge = dist;
var Ru = ["$connect", "$disconnect", "$on", "$transaction", "$extends"], No = Ru;
function _o(e9) {
  if (e9 instanceof ge.Sql) return ku(e9);
  if (ar(e9)) return Ou(e9);
  if (Array.isArray(e9)) {
    let r = [e9[0]];
    for (let n = 1; n < e9.length; n++) r[n] = wt(e9[n]);
    return r;
  }
  let t = {};
  for (let r in e9) t[r] = wt(e9[r]);
  return t;
}
function ku(e9) {
  return new ge.Sql(e9.strings, e9.values);
}
function Ou(e9) {
  return new ft(e9.sql, e9.values);
}
function wt(e9) {
  if (typeof e9 != "object" || e9 == null || e9 instanceof ge.ObjectEnumValue || De(e9)) return e9;
  if (Ce(e9)) return new ge.Decimal(e9.toFixed());
  if (ve(e9)) return /* @__PURE__ */ new Date(+e9);
  if (ArrayBuffer.isView(e9)) return e9.slice(0);
  if (Array.isArray(e9)) {
    let t = e9.length, r;
    for (r = Array(t); t--; ) r[t] = wt(e9[t]);
    return r;
  }
  if (typeof e9 == "object") {
    let t = {};
    for (let r in e9) r === "__proto__" ? Object.defineProperty(t, r, { value: wt(e9[r]), configurable: true, enumerable: true, writable: true }) : t[r] = wt(e9[r]);
    return t;
  }
  X(e9, "Unknown value");
}
function $o(e9, t, r, n = 0) {
  return e9._createPrismaPromise((i) => {
    var _a4;
    let o = t.customDataProxyFetch;
    return "transaction" in t && i !== void 0 && (((_a4 = t.transaction) == null ? void 0 : _a4.kind) === "batch" && t.transaction.lock.then(), t.transaction = i), n === r.length ? e9._executeRequest(t) : r[n]({ model: t.model, operation: t.model ? t.action : t.clientMethod, args: _o(t.args ?? {}), __internalParams: t, query: (s, a = t) => {
      let l = a.customDataProxyFetch;
      return a.customDataProxyFetch = jo(o, l), a.args = s, $o(e9, a, r, n + 1);
    } });
  });
}
function qo(e9, t) {
  let { jsModelName: r, action: n, clientMethod: i } = t, o = r ? n : i;
  if (e9._extensions.isEmpty()) return e9._executeRequest(t);
  let s = e9._extensions.getAllQueryCallbacks(r ?? "$none", o);
  return $o(e9, t, s);
}
function Vo(e9) {
  return (t) => {
    let r = { requests: t }, n = t[0].extensions.getAllBatchQueryCallbacks();
    return n.length ? Uo(r, n, 0, e9) : e9(r);
  };
}
function Uo(e9, t, r, n) {
  if (r === t.length) return n(e9);
  let i = e9.customDataProxyFetch, o = e9.requests[0].transaction;
  return t[r]({ args: { queries: e9.requests.map((s) => ({ model: s.modelName, operation: s.action, args: s.args })), transaction: o ? { isolationLevel: o.kind === "batch" ? o.isolationLevel : void 0 } : void 0 }, __internalParams: e9, query(s, a = e9) {
    let l = a.customDataProxyFetch;
    return a.customDataProxyFetch = jo(i, l), Uo(a, t, r + 1, n);
  } });
}
var Lo = (e9) => e9;
function jo(e9 = Lo, t = Lo) {
  return (r) => e9(t(r));
}
var Go = dist;
var xt = dist;
function b(e9, t) {
  throw new Error(t);
}
function fn(e9, t) {
  return e9 === t || e9 !== null && t !== null && typeof e9 == "object" && typeof t == "object" && Object.keys(e9).length === Object.keys(t).length && Object.keys(e9).every((r) => fn(e9[r], t[r]));
}
function qe(e9, t) {
  let r = Object.keys(e9), n = Object.keys(t);
  return (r.length < n.length ? r : n).every((o) => {
    var _a4, _b2;
    if (typeof e9[o] == typeof t[o] && typeof e9[o] != "object") return e9[o] === t[o];
    if (xt.Decimal.isDecimal(e9[o]) || xt.Decimal.isDecimal(t[o])) {
      let s = Bo(e9[o]), a = Bo(t[o]);
      return s && a && s.equals(a);
    } else if (e9[o] instanceof Uint8Array || t[o] instanceof Uint8Array) {
      let s = Qo(e9[o]), a = Qo(t[o]);
      return s && a && s.equals(a);
    } else {
      if (e9[o] instanceof Date || t[o] instanceof Date) return ((_a4 = Ho(e9[o])) == null ? void 0 : _a4.getTime()) === ((_b2 = Ho(t[o])) == null ? void 0 : _b2.getTime());
      if (typeof e9[o] == "bigint" || typeof t[o] == "bigint") return Jo(e9[o]) === Jo(t[o]);
      if (typeof e9[o] == "number" || typeof t[o] == "number") return Wo(e9[o]) === Wo(t[o]);
    }
    return fn(e9[o], t[o]);
  });
}
function Bo(e9) {
  return xt.Decimal.isDecimal(e9) ? e9 : typeof e9 == "number" || typeof e9 == "string" ? new xt.Decimal(e9) : void 0;
}
function Qo(e9) {
  return Buffer.isBuffer(e9) ? e9 : e9 instanceof Uint8Array ? Buffer.from(e9.buffer, e9.byteOffset, e9.byteLength) : typeof e9 == "string" ? Buffer.from(e9, "base64") : void 0;
}
function Ho(e9) {
  return e9 instanceof Date ? e9 : typeof e9 == "string" || typeof e9 == "number" ? new Date(e9) : void 0;
}
function Jo(e9) {
  return typeof e9 == "bigint" ? e9 : typeof e9 == "number" || typeof e9 == "string" ? BigInt(e9) : void 0;
}
function Wo(e9) {
  return typeof e9 == "number" ? e9 : typeof e9 == "string" ? Number(e9) : void 0;
}
function bt(e9) {
  return JSON.stringify(e9, (t, r) => typeof r == "bigint" ? r.toString() : ArrayBuffer.isView(r) ? Buffer.from(r.buffer, r.byteOffset, r.byteLength).toString("base64") : r);
}
function Iu(e9) {
  return e9 !== null && typeof e9 == "object" && typeof e9.$type == "string";
}
function Fu(e9, t) {
  let r = {};
  for (let n of Object.keys(e9)) r[n] = t(e9[n], n);
  return r;
}
function le(e9) {
  return e9 === null ? e9 : Array.isArray(e9) ? e9.map(le) : typeof e9 == "object" ? Iu(e9) ? Mu(e9) : e9.constructor !== null && e9.constructor.name !== "Object" ? e9 : Fu(e9, le) : e9;
}
function Mu({ $type: e9, value: t }) {
  switch (e9) {
    case "BigInt":
      return BigInt(t);
    case "Bytes": {
      let { buffer: r, byteOffset: n, byteLength: i } = Buffer.from(t, "base64");
      return new Uint8Array(r, n, i);
    }
    case "DateTime":
      return new Date(t);
    case "Decimal":
      return new Go.Decimal(t);
    case "Json":
      return JSON.parse(t);
    default:
      b(t, "Unknown tagged value");
  }
}
function dr(e9) {
  return e9.name === "DriverAdapterError" && typeof e9.cause == "object";
}
var d = { Int32: 0, Int64: 1, Float: 2, Double: 3, Numeric: 4, Boolean: 5, Character: 6, Text: 7, Date: 8, Time: 9, DateTime: 10, Json: 11, Enum: 12, Bytes: 13, Set: 14, Uuid: 15, Int32Array: 64, Int64Array: 65, FloatArray: 66, DoubleArray: 67, NumericArray: 68, BooleanArray: 69, CharacterArray: 70, TextArray: 71, DateArray: 72, TimeArray: 73, DateTimeArray: 74, JsonArray: 75, EnumArray: 76, BytesArray: 77, UuidArray: 78, UnknownNumber: 128 };
var O = class extends Error {
  constructor(t, r, n) {
    super(t);
    __publicField(this, "name", "UserFacingError");
    __publicField(this, "code");
    __publicField(this, "meta");
    this.code = r, this.meta = n ?? {};
  }
  toQueryResponseErrorObject() {
    return { error: this.message, user_facing_error: { is_panic: false, message: this.message, meta: this.meta, error_code: this.code } };
  }
};
function Ve(e9) {
  if (!dr(e9)) throw e9;
  let t = Du(e9), r = Ko(e9);
  throw !t || !r ? e9 : new O(r, t, { driverAdapterError: e9 });
}
function yn(e9) {
  throw dr(e9) ? new O(`Raw query failed. Code: \`${e9.cause.originalCode ?? "N/A"}\`. Message: \`${e9.cause.originalMessage ?? Ko(e9)}\``, "P2010", { driverAdapterError: e9 }) : e9;
}
function Du(e9) {
  switch (e9.cause.kind) {
    case "AuthenticationFailed":
      return "P1000";
    case "DatabaseNotReachable":
      return "P1001";
    case "DatabaseDoesNotExist":
      return "P1003";
    case "SocketTimeout":
      return "P1008";
    case "DatabaseAlreadyExists":
      return "P1009";
    case "DatabaseAccessDenied":
      return "P1010";
    case "TlsConnectionError":
      return "P1011";
    case "ConnectionClosed":
      return "P1017";
    case "TransactionAlreadyClosed":
      return "P1018";
    case "LengthMismatch":
      return "P2000";
    case "UniqueConstraintViolation":
      return "P2002";
    case "ForeignKeyConstraintViolation":
      return "P2003";
    case "InvalidInputValue":
      return "P2007";
    case "UnsupportedNativeDataType":
      return "P2010";
    case "NullConstraintViolation":
      return "P2011";
    case "ValueOutOfRange":
      return "P2020";
    case "TableDoesNotExist":
      return "P2021";
    case "ColumnNotFound":
      return "P2022";
    case "InvalidIsolationLevel":
    case "InconsistentColumnData":
      return "P2023";
    case "MissingFullTextSearchIndex":
      return "P2030";
    case "TransactionWriteConflict":
      return "P2034";
    case "GenericJs":
      return "P2036";
    case "TooManyConnections":
      return "P2037";
    case "postgres":
    case "sqlite":
    case "mysql":
    case "mssql":
      return;
    default:
      b(e9.cause, `Unknown error: ${e9.cause}`);
  }
}
function Ko(e9) {
  switch (e9.cause.kind) {
    case "AuthenticationFailed":
      return `Authentication failed against the database server, the provided database credentials for \`${e9.cause.user ?? "(not available)"}\` are not valid`;
    case "DatabaseNotReachable": {
      let t = e9.cause.host && e9.cause.port ? `${e9.cause.host}:${e9.cause.port}` : e9.cause.host;
      return `Can't reach database server${t ? ` at ${t}` : ""}`;
    }
    case "DatabaseDoesNotExist":
      return `Database \`${e9.cause.db ?? "(not available)"}\` does not exist on the database server`;
    case "SocketTimeout":
      return "Operation has timed out";
    case "DatabaseAlreadyExists":
      return `Database \`${e9.cause.db ?? "(not available)"}\` already exists on the database server`;
    case "DatabaseAccessDenied":
      return `User was denied access on the database \`${e9.cause.db ?? "(not available)"}\``;
    case "TlsConnectionError":
      return `Error opening a TLS connection: ${e9.cause.reason}`;
    case "ConnectionClosed":
      return "Server has closed the connection.";
    case "TransactionAlreadyClosed":
      return e9.cause.cause;
    case "LengthMismatch":
      return `The provided value for the column is too long for the column's type. Column: ${e9.cause.column ?? "(not available)"}`;
    case "UniqueConstraintViolation":
      return `Unique constraint failed on the ${gn(e9.cause.constraint)}`;
    case "ForeignKeyConstraintViolation":
      return `Foreign key constraint violated on the ${gn(e9.cause.constraint)}`;
    case "UnsupportedNativeDataType":
      return `Failed to deserialize column of type '${e9.cause.type}'. If you're using $queryRaw and this column is explicitly marked as \`Unsupported\` in your Prisma schema, try casting this column to any supported Prisma type such as \`String\`.`;
    case "NullConstraintViolation":
      return `Null constraint violation on the ${gn(e9.cause.constraint)}`;
    case "ValueOutOfRange":
      return `Value out of range for the type: ${e9.cause.cause}`;
    case "TableDoesNotExist":
      return `The table \`${e9.cause.table ?? "(not available)"}\` does not exist in the current database.`;
    case "ColumnNotFound":
      return `The column \`${e9.cause.column ?? "(not available)"}\` does not exist in the current database.`;
    case "InvalidIsolationLevel":
      return `Error in connector: Conversion error: ${e9.cause.level}`;
    case "InconsistentColumnData":
      return `Inconsistent column data: ${e9.cause.cause}`;
    case "MissingFullTextSearchIndex":
      return "Cannot find a fulltext index to use for the native search, try adding a @@fulltext([Fields...]) to your schema";
    case "TransactionWriteConflict":
      return "Transaction failed due to a write conflict or a deadlock. Please retry your transaction";
    case "GenericJs":
      return `Error in external connector (id ${e9.cause.id})`;
    case "TooManyConnections":
      return `Too many database connections opened: ${e9.cause.cause}`;
    case "InvalidInputValue":
      return `Invalid input value: ${e9.cause.message}`;
    case "sqlite":
    case "postgres":
    case "mysql":
    case "mssql":
      return;
    default:
      b(e9.cause, `Unknown error: ${e9.cause}`);
  }
}
function gn(e9) {
  return e9 && "fields" in e9 ? `fields: (${e9.fields.map((t) => `\`${t}\``).join(", ")})` : e9 && "index" in e9 ? `constraint: \`${e9.index}\`` : e9 && "foreignKey" in e9 ? "foreign key" : "(not available)";
}
function zo(e9, t) {
  let r = e9.map((i) => t.keys.reduce((o, s) => (o[s] = le(i[s]), o), {})), n = new Set(t.nestedSelection);
  return t.arguments.map((i) => {
    let o = r.findIndex((s) => qe(s, i));
    if (o === -1) return t.expectNonEmpty ? new O("An operation failed because it depends on one or more records that were required but not found", "P2025") : null;
    {
      let s = Object.entries(e9[o]).filter(([a]) => n.has(a));
      return Object.fromEntries(s);
    }
  });
}
var Yo = dist;
var A = class extends O {
  constructor(t, r) {
    super(t, "P2023", r);
    __publicField(this, "name", "DataMapperError");
  }
};
function Xo(e9, t, r) {
  switch (t.type) {
    case "affectedRows":
      if (typeof e9 != "number") throw new A(`Expected an affected rows count, got: ${typeof e9} (${e9})`);
      return { count: e9 };
    case "object":
      return wn(e9, t.fields, r, t.skipNulls);
    case "field":
      return hn(e9, "<result>", t.fieldType, r);
    default:
      b(t, `Invalid data mapping type: '${t.type}'`);
  }
}
function wn(e9, t, r, n) {
  if (e9 === null) return null;
  if (Array.isArray(e9)) {
    let i = e9;
    return n && (i = i.filter((o) => o !== null)), i.map((o) => Zo(o, t, r));
  }
  if (typeof e9 == "object") return Zo(e9, t, r);
  if (typeof e9 == "string") {
    let i;
    try {
      i = JSON.parse(e9);
    } catch (o) {
      throw new A("Expected an array or object, got a string that is not valid JSON", { cause: o });
    }
    return wn(i, t, r, n);
  }
  throw new A(`Expected an array or an object, got: ${typeof e9}`);
}
function Zo(e9, t, r) {
  if (typeof e9 != "object") throw new A(`Expected an object, but got '${typeof e9}'`);
  let n = {};
  for (let [i, o] of Object.entries(t)) switch (o.type) {
    case "affectedRows":
      throw new A(`Unexpected 'AffectedRows' node in data mapping for field '${i}'`);
    case "object": {
      if (o.serializedName !== null && !Object.hasOwn(e9, o.serializedName)) throw new A(`Missing data field (Object): '${i}'; node: ${JSON.stringify(o)}; data: ${JSON.stringify(e9)}`);
      let s = o.serializedName !== null ? e9[o.serializedName] : e9;
      n[i] = wn(s, o.fields, r, o.skipNulls);
      break;
    }
    case "field":
      {
        let s = o.dbName;
        if (Object.hasOwn(e9, s)) n[i] = Nu(e9[s], s, o.fieldType, r);
        else throw new A(`Missing data field (Value): '${s}'; node: ${JSON.stringify(o)}; data: ${JSON.stringify(e9)}`);
      }
      break;
    default:
      b(o, `DataMapper: Invalid data mapping node type: '${o.type}'`);
  }
  return n;
}
function Nu(e9, t, r, n) {
  return e9 === null ? r.arity === "list" ? [] : null : r.arity === "list" ? e9.map((o, s) => hn(o, `${t}[${s}]`, r, n)) : hn(e9, t, r, n);
}
function hn(e9, t, r, n) {
  switch (r.type) {
    case "unsupported":
      return e9;
    case "string": {
      if (typeof e9 != "string") throw new A(`Expected a string in column '${t}', got ${typeof e9}: ${e9}`);
      return e9;
    }
    case "int":
      switch (typeof e9) {
        case "number":
          return Math.trunc(e9);
        case "string": {
          let i = Math.trunc(Number(e9));
          if (Number.isNaN(i) || !Number.isFinite(i)) throw new A(`Expected an integer in column '${t}', got string: ${e9}`);
          if (!Number.isSafeInteger(i)) throw new A(`Integer value in column '${t}' is too large to represent as a JavaScript number without loss of precision, got: ${e9}. Consider using BigInt type.`);
          return i;
        }
        default:
          throw new A(`Expected an integer in column '${t}', got ${typeof e9}: ${e9}`);
      }
    case "bigint": {
      if (typeof e9 != "number" && typeof e9 != "string") throw new A(`Expected a bigint in column '${t}', got ${typeof e9}: ${e9}`);
      return { $type: "BigInt", value: e9 };
    }
    case "float": {
      if (typeof e9 == "number") return e9;
      if (typeof e9 == "string") {
        let i = Number(e9);
        if (Number.isNaN(i) && !/^[-+]?nan$/.test(e9.toLowerCase())) throw new A(`Expected a float in column '${t}', got string: ${e9}`);
        return i;
      }
      throw new A(`Expected a float in column '${t}', got ${typeof e9}: ${e9}`);
    }
    case "boolean": {
      if (typeof e9 == "boolean") return e9;
      if (typeof e9 == "number") return e9 === 1;
      if (typeof e9 == "string") {
        if (e9 === "true" || e9 === "TRUE" || e9 === "1") return true;
        if (e9 === "false" || e9 === "FALSE" || e9 === "0") return false;
        throw new A(`Expected a boolean in column '${t}', got ${typeof e9}: ${e9}`);
      }
      if (Array.isArray(e9) || e9 instanceof Uint8Array) {
        for (let i of e9) if (i !== 0) return true;
        return false;
      }
      throw new A(`Expected a boolean in column '${t}', got ${typeof e9}: ${e9}`);
    }
    case "decimal":
      if (typeof e9 != "number" && typeof e9 != "string" && !Yo.Decimal.isDecimal(e9)) throw new A(`Expected a decimal in column '${t}', got ${typeof e9}: ${e9}`);
      return { $type: "Decimal", value: e9 };
    case "datetime": {
      if (typeof e9 == "string") return { $type: "DateTime", value: Lu(e9) };
      if (typeof e9 == "number" || e9 instanceof Date) return { $type: "DateTime", value: e9 };
      throw new A(`Expected a date in column '${t}', got ${typeof e9}: ${e9}`);
    }
    case "object":
      return { $type: "Json", value: bt(e9) };
    case "json":
      return { $type: "Json", value: `${e9}` };
    case "bytes": {
      switch (r.encoding) {
        case "base64":
          if (typeof e9 != "string") throw new A(`Expected a base64-encoded byte array in column '${t}', got ${typeof e9}: ${e9}`);
          return { $type: "Bytes", value: e9 };
        case "hex":
          if (typeof e9 != "string" || !e9.startsWith("\\x")) throw new A(`Expected a hex-encoded byte array in column '${t}', got ${typeof e9}: ${e9}`);
          return { $type: "Bytes", value: Buffer.from(e9.slice(2), "hex").toString("base64") };
        case "array":
          if (Array.isArray(e9)) return { $type: "Bytes", value: Buffer.from(e9).toString("base64") };
          if (e9 instanceof Uint8Array) return { $type: "Bytes", value: Buffer.from(e9).toString("base64") };
          throw new A(`Expected a byte array in column '${t}', got ${typeof e9}: ${e9}`);
        default:
          b(r.encoding, `DataMapper: Unknown bytes encoding: ${r.encoding}`);
      }
      break;
    }
    case "enum": {
      let i = n[r.name];
      if (i === void 0) throw new A(`Unknown enum '${r.name}'`);
      let o = i[`${e9}`];
      if (o === void 0) throw new A(`Value '${e9}' not found in enum '${r.name}'`);
      return o;
    }
    default:
      b(r, `DataMapper: Unknown result type: ${r.type}`);
  }
}
var _u = /\d{2}:\d{2}:\d{2}(?:\.\d+)?(Z|[+-]\d{2}(:?\d{2})?)?$/;
function Lu(e9) {
  let t = _u.exec(e9);
  if (t === null) return `${e9}T00:00:00Z`;
  let r = e9, [n, i, o] = t;
  if (i !== void 0 && i !== "Z" && o === void 0 ? r = `${e9}:00` : i === void 0 && (r = `${e9}Z`), n.length === e9.length) return `1970-01-01T${r}`;
  let s = t.index - 1;
  return r[s] === " " && (r = `${r.slice(0, s)}T${r.slice(s + 1)}`), r;
}
function $u(e9) {
  let t = Object.entries(e9);
  return t.length === 0 ? "" : (t.sort(([n], [i]) => n.localeCompare(i)), `/*${t.map(([n, i]) => {
    let o = encodeURIComponent(n), s = encodeURIComponent(i).replace(/'/g, "\\'");
    return `${o}='${s}'`;
  }).join(",")}*/`);
}
function mr(e9, t) {
  let r = {};
  for (let n of e9) {
    let i = n(t);
    for (let [o, s] of Object.entries(i)) s !== void 0 && (r[o] = s);
  }
  return r;
}
function es(e9, t) {
  let r = mr(e9, t);
  return $u(r);
}
function ts(e9, t) {
  return t ? `${e9} ${t}` : e9;
}
var Et;
(function(e9) {
  e9[e9.INTERNAL = 0] = "INTERNAL", e9[e9.SERVER = 1] = "SERVER", e9[e9.CLIENT = 2] = "CLIENT", e9[e9.PRODUCER = 3] = "PRODUCER", e9[e9.CONSUMER = 4] = "CONSUMER";
})(Et || (Et = {}));
function qu(e9) {
  switch (e9) {
    case "postgresql":
    case "postgres":
    case "prisma+postgres":
      return "postgresql";
    case "sqlserver":
      return "mssql";
    case "mysql":
    case "sqlite":
    case "cockroachdb":
    case "mongodb":
      return e9;
    default:
      b(e9, `Unknown provider: ${e9}`);
  }
}
async function fr({ query: e9, tracingHelper: t, provider: r, onQuery: n, execute: i }) {
  return await t.runInChildSpan({ name: "db_query", kind: Et.CLIENT, attributes: { "db.query.text": e9.sql, "db.system.name": qu(r) } }, async () => {
    let o = /* @__PURE__ */ new Date(), s = performance.now(), a = await i(), l = performance.now();
    return n == null ? void 0 : n({ timestamp: o, duration: l - s, query: e9.sql, params: e9.args }), a;
  });
}
function ye(e9, t) {
  var r = "000000000" + e9;
  return r.substr(r.length - t);
}
var rs = V(require$$6, 1);
function Vu() {
  try {
    return rs.default.hostname();
  } catch {
    return process.env._CLUSTER_NETWORK_NAME_ || process.env.COMPUTERNAME || "hostname";
  }
}
var ns = 2, Uu = ye(process.pid.toString(36), ns), is = Vu(), ju = is.length, Bu = ye(is.split("").reduce(function(e9, t) {
  return +e9 + t.charCodeAt(0);
}, +ju + 36).toString(36), ns);
function xn() {
  return Uu + Bu;
}
function gr(e9) {
  return typeof e9 == "string" && /^c[a-z0-9]{20,32}$/.test(e9);
}
function bn(e9) {
  let n = Math.pow(36, 4), i = 0;
  function o() {
    return ye((Math.random() * n << 0).toString(36), 4);
  }
  function s() {
    return i = i < n ? i : 0, i++, i - 1;
  }
  function a() {
    var l = "c", c = (/* @__PURE__ */ new Date()).getTime().toString(36), u = ye(s().toString(36), 4), p = e9(), y = o() + o();
    return l + c + u + p + y;
  }
  return a.fingerprint = e9, a.isCuid = gr, a;
}
var Qu = bn(xn);
var os = Qu;
var ia = V(Ks());
var kn = require$$0$1;
var zs = "useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict";
var Op = 128, we, Be;
function Ip(e9) {
  !we || we.length < e9 ? (we = Buffer.allocUnsafe(e9 * Op), kn.webcrypto.getRandomValues(we), Be = 0) : Be + e9 > we.length && (kn.webcrypto.getRandomValues(we), Be = 0), Be += e9;
}
function On(e9 = 21) {
  Ip(e9 |= 0);
  let t = "";
  for (let r = Be - e9; r < Be; r++) t += zs[we[r] & 63];
  return t;
}
var Ct = V(require$$0$1, 1);
var Ys = "0123456789ABCDEFGHJKMNPQRSTVWXYZ", Rt = 32;
var Fp = 16, Xs = 10, Zs = 281474976710655;
var xe;
(function(e9) {
  e9.Base32IncorrectEncoding = "B32_ENC_INVALID", e9.DecodeTimeInvalidCharacter = "DEC_TIME_CHAR", e9.DecodeTimeValueMalformed = "DEC_TIME_MALFORMED", e9.EncodeTimeNegative = "ENC_TIME_NEG", e9.EncodeTimeSizeExceeded = "ENC_TIME_SIZE_EXCEED", e9.EncodeTimeValueMalformed = "ENC_TIME_MALFORMED", e9.PRNGDetectFailure = "PRNG_DETECT", e9.ULIDInvalid = "ULID_INVALID", e9.Unexpected = "UNEXPECTED", e9.UUIDInvalid = "UUID_INVALID";
})(xe || (xe = {}));
var be = class extends Error {
  constructor(t, r) {
    super(`${r} (${t})`), this.name = "ULIDError", this.code = t;
  }
};
function Mp(e9) {
  let t = Math.floor(e9() * Rt);
  return t === Rt && (t = Rt - 1), Ys.charAt(t);
}
function Dp(e9) {
  var _a4;
  let t = Np(), r = t && (t.crypto || t.msCrypto) || (typeof Ct.default < "u" ? Ct.default : null);
  if (typeof (r == null ? void 0 : r.getRandomValues) == "function") return () => {
    let n = new Uint8Array(1);
    return r.getRandomValues(n), n[0] / 255;
  };
  if (typeof (r == null ? void 0 : r.randomBytes) == "function") return () => r.randomBytes(1).readUInt8() / 255;
  if ((_a4 = Ct.default) == null ? void 0 : _a4.randomBytes) return () => Ct.default.randomBytes(1).readUInt8() / 255;
  throw new be(xe.PRNGDetectFailure, "Failed to find a reliable PRNG");
}
function Np() {
  return $p() ? self : typeof window < "u" ? window : typeof commonjsGlobal < "u" ? commonjsGlobal : typeof globalThis < "u" ? globalThis : null;
}
function _p(e9, t) {
  let r = "";
  for (; e9 > 0; e9--) r = Mp(t) + r;
  return r;
}
function Lp(e9, t = Xs) {
  if (isNaN(e9)) throw new be(xe.EncodeTimeValueMalformed, `Time must be a number: ${e9}`);
  if (e9 > Zs) throw new be(xe.EncodeTimeSizeExceeded, `Cannot encode a time larger than ${Zs}: ${e9}`);
  if (e9 < 0) throw new be(xe.EncodeTimeNegative, `Time must be positive: ${e9}`);
  if (Number.isInteger(e9) === false) throw new be(xe.EncodeTimeValueMalformed, `Time must be an integer: ${e9}`);
  let r, n = "";
  for (let i = t; i > 0; i--) r = e9 % Rt, n = Ys.charAt(r) + n, e9 = (e9 - r) / Rt;
  return n;
}
function $p() {
  return typeof WorkerGlobalScope < "u" && self instanceof WorkerGlobalScope;
}
function ea(e9, t) {
  let r = Dp(), n = Date.now();
  return Lp(n, Xs) + _p(Fp, r);
}
var I = [];
for (let e9 = 0; e9 < 256; ++e9) I.push((e9 + 256).toString(16).slice(1));
function xr(e9, t = 0) {
  return (I[e9[t + 0]] + I[e9[t + 1]] + I[e9[t + 2]] + I[e9[t + 3]] + "-" + I[e9[t + 4]] + I[e9[t + 5]] + "-" + I[e9[t + 6]] + I[e9[t + 7]] + "-" + I[e9[t + 8]] + I[e9[t + 9]] + "-" + I[e9[t + 10]] + I[e9[t + 11]] + I[e9[t + 12]] + I[e9[t + 13]] + I[e9[t + 14]] + I[e9[t + 15]]).toLowerCase();
}
var ta = require$$0$1, Er = new Uint8Array(256), br = Er.length;
function Qe() {
  return br > Er.length - 16 && ((0, ta.randomFillSync)(Er), br = 0), Er.slice(br, br += 16);
}
var ra = require$$0$1, In = { randomUUID: ra.randomUUID };
function qp(e9, t, r) {
  var _a4;
  if (In.randomUUID && !t && !e9) return In.randomUUID();
  e9 = e9 || {};
  let n = e9.random ?? ((_a4 = e9.rng) == null ? void 0 : _a4.call(e9)) ?? Qe();
  if (n.length < 16) throw new Error("Random bytes length must be >= 16");
  if (n[6] = n[6] & 15 | 64, n[8] = n[8] & 63 | 128, t) {
    if (r = r || 0, r < 0 || r + 16 > t.length) throw new RangeError(`UUID byte range ${r}:${r + 15} is out of buffer bounds`);
    for (let i = 0; i < 16; ++i) t[r + i] = n[i];
    return t;
  }
  return xr(n);
}
var Fn = qp;
var Mn = {};
function Vp(e9, t, r) {
  var _a4;
  let n;
  if (e9) n = na(e9.random ?? ((_a4 = e9.rng) == null ? void 0 : _a4.call(e9)) ?? Qe(), e9.msecs, e9.seq, t, r);
  else {
    let i = Date.now(), o = Qe();
    Up(Mn, i, o), n = na(o, Mn.msecs, Mn.seq, t, r);
  }
  return t ?? xr(n);
}
function Up(e9, t, r) {
  return e9.msecs ?? (e9.msecs = -1 / 0), e9.seq ?? (e9.seq = 0), t > e9.msecs ? (e9.seq = r[6] << 23 | r[7] << 16 | r[8] << 8 | r[9], e9.msecs = t) : (e9.seq = e9.seq + 1 | 0, e9.seq === 0 && e9.msecs++), e9;
}
function na(e9, t, r, n, i = 0) {
  if (e9.length < 16) throw new Error("Random bytes length must be >= 16");
  if (!n) n = new Uint8Array(16), i = 0;
  else if (i < 0 || i + 16 > n.length) throw new RangeError(`UUID byte range ${i}:${i + 15} is out of buffer bounds`);
  return t ?? (t = Date.now()), r ?? (r = e9[6] * 127 << 24 | e9[7] << 16 | e9[8] << 8 | e9[9]), n[i++] = t / 1099511627776 & 255, n[i++] = t / 4294967296 & 255, n[i++] = t / 16777216 & 255, n[i++] = t / 65536 & 255, n[i++] = t / 256 & 255, n[i++] = t & 255, n[i++] = 112 | r >>> 28 & 15, n[i++] = r >>> 20 & 255, n[i++] = 128 | r >>> 14 & 63, n[i++] = r >>> 6 & 255, n[i++] = r << 2 & 255 | e9[10] & 3, n[i++] = e9[11], n[i++] = e9[12], n[i++] = e9[13], n[i++] = e9[14], n[i++] = e9[15], n;
}
var Dn = Vp;
var Tr = (_e2 = class {
  constructor() {
    __privateAdd(this, _t2, {});
    this.register("uuid", new _n()), this.register("cuid", new Ln()), this.register("ulid", new $n()), this.register("nanoid", new qn()), this.register("product", new Vn());
  }
  snapshot() {
    return Object.create(__privateGet(this, _t2), { now: { value: new Nn() } });
  }
  register(t, r) {
    __privateGet(this, _t2)[t] = r;
  }
}, _t2 = new WeakMap(), _e2), Nn = (_f = class {
  constructor() {
    __privateAdd(this, _t3, /* @__PURE__ */ new Date());
  }
  generate() {
    return __privateGet(this, _t3).toISOString();
  }
}, _t3 = new WeakMap(), _f), _n = class {
  generate(t) {
    if (t === 4) return Fn();
    if (t === 7) return Dn();
    throw new Error("Invalid UUID generator arguments");
  }
}, Ln = class {
  generate(t) {
    if (t === 1) return os();
    if (t === 2) return (0, ia.createId)();
    throw new Error("Invalid CUID generator arguments");
  }
}, $n = class {
  generate() {
    return ea();
  }
}, qn = class {
  generate(t) {
    if (typeof t == "number") return On(t);
    if (t === void 0) return On();
    throw new Error("Invalid Nanoid generator arguments");
  }
}, Vn = class {
  generate(t, r) {
    if (t === void 0 || r === void 0) throw new Error("Invalid Product generator arguments");
    return Array.isArray(t) && Array.isArray(r) ? t.flatMap((n) => r.map((i) => [n, i])) : Array.isArray(t) ? t.map((n) => [n, r]) : Array.isArray(r) ? r.map((n) => [t, n]) : [[t, r]];
  }
};
function Pr(e9, t) {
  return e9 == null ? e9 : typeof e9 == "string" ? Pr(JSON.parse(e9), t) : Array.isArray(e9) ? Bp(e9, t) : jp(e9, t);
}
function jp(e9, t) {
  if (t.pagination) {
    let { skip: r, take: n, cursor: i } = t.pagination;
    if (r !== null && r > 0 || n === 0 || i !== null && !qe(e9, i)) return null;
  }
  return sa(e9, t.nested);
}
function sa(e9, t) {
  for (let [r, n] of Object.entries(t)) e9[r] = Pr(e9[r], n);
  return e9;
}
function Bp(e9, t) {
  if (t.distinct !== null) {
    let r = t.linkingFields !== null ? [...t.distinct, ...t.linkingFields] : t.distinct;
    e9 = Qp(e9, r);
  }
  return t.pagination && (e9 = Hp(e9, t.pagination, t.linkingFields)), t.reverse && e9.reverse(), Object.keys(t.nested).length === 0 ? e9 : e9.map((r) => sa(r, t.nested));
}
function Qp(e9, t) {
  let r = /* @__PURE__ */ new Set(), n = [];
  for (let i of e9) {
    let o = He(i, t);
    r.has(o) || (r.add(o), n.push(i));
  }
  return n;
}
function Hp(e9, t, r) {
  if (r === null) return oa(e9, t);
  let n = /* @__PURE__ */ new Map();
  for (let o of e9) {
    let s = He(o, r);
    n.has(s) || n.set(s, []), n.get(s).push(o);
  }
  let i = Array.from(n.entries());
  return i.sort(([o], [s]) => o < s ? -1 : o > s ? 1 : 0), i.flatMap(([, o]) => oa(o, t));
}
function oa(e9, { cursor: t, skip: r, take: n }) {
  let i = t !== null ? e9.findIndex((a) => qe(a, t)) : 0;
  if (i === -1) return [];
  let o = i + (r ?? 0), s = n !== null ? o + n : e9.length;
  return e9.slice(o, s);
}
function He(e9, t) {
  return JSON.stringify(t.map((r) => e9[r]));
}
function Un(e9) {
  return typeof e9 == "object" && e9 !== null && e9.prisma__type === "param";
}
function jn(e9) {
  return typeof e9 == "object" && e9 !== null && e9.prisma__type === "generatorCall";
}
function Hn(e9, t, r, n) {
  let i = e9.args.map((o) => H(o, t, r));
  switch (e9.type) {
    case "rawSql":
      return [Gp(e9.sql, i, e9.argTypes)];
    case "templateSql":
      return (e9.chunkable ? zp(e9.fragments, i, n) : [i]).map((s) => {
        if (n !== void 0 && s.length > n) throw new O("The query parameter limit supported by your database is exceeded.", "P2029");
        return Jp(e9.fragments, e9.placeholderFormat, s, e9.argTypes);
      });
    default:
      b(e9.type, "Invalid query type");
  }
}
function H(e9, t, r) {
  for (; Kp(e9); ) if (Un(e9)) {
    let n = t[e9.prisma__value.name];
    if (n === void 0) throw new Error(`Missing value for query variable ${e9.prisma__value.name}`);
    e9 = n;
  } else if (jn(e9)) {
    let { name: n, args: i } = e9.prisma__value, o = r[n];
    if (!o) throw new Error(`Encountered an unknown generator '${n}'`);
    e9 = o.generate(...i.map((s) => H(s, t, r)));
  } else b(e9, `Unexpected unevaluated value type: ${e9}`);
  return Array.isArray(e9) && (e9 = e9.map((n) => H(n, t, r))), e9;
}
function Jp(e9, t, r, n) {
  let i = "", o = { placeholderNumber: 1 }, s = [], a = [];
  for (let l of Qn(e9, r, n)) {
    if (i += Wp(l, t, o), l.type === "stringChunk") continue;
    let c = s.length, u = s.push(...aa(l)) - c;
    if (l.argType.arity === "tuple") {
      if (u % l.argType.elements.length !== 0) throw new Error(`Malformed query template. Expected the number of parameters to match the tuple arity, but got ${u} parameters for a tuple of arity ${l.argType.elements.length}.`);
      for (let p = 0; p < u / l.argType.elements.length; p++) a.push(...l.argType.elements);
    } else for (let p = 0; p < u; p++) a.push(l.argType);
  }
  return { sql: i, args: s, argTypes: a };
}
function Wp(e9, t, r) {
  let n = e9.type;
  switch (n) {
    case "parameter":
      return Bn(t, r.placeholderNumber++);
    case "stringChunk":
      return e9.chunk;
    case "parameterTuple":
      return `(${e9.value.length == 0 ? "NULL" : e9.value.map(() => Bn(t, r.placeholderNumber++)).join(",")})`;
    case "parameterTupleList":
      return e9.value.map((i) => {
        let o = i.map(() => Bn(t, r.placeholderNumber++)).join(e9.itemSeparator);
        return `${e9.itemPrefix}${o}${e9.itemSuffix}`;
      }).join(e9.groupSeparator);
    default:
      b(n, "Invalid fragment type");
  }
}
function Bn(e9, t) {
  return e9.hasNumbering ? `${e9.prefix}${t}` : e9.prefix;
}
function Gp(e9, t, r) {
  return { sql: e9, args: t, argTypes: r };
}
function Kp(e9) {
  return Un(e9) || jn(e9);
}
function* Qn(e9, t, r) {
  let n = 0;
  for (let i of e9) switch (i.type) {
    case "parameter": {
      if (n >= t.length) throw new Error(`Malformed query template. Fragments attempt to read over ${t.length} parameters.`);
      yield { ...i, value: t[n], argType: r == null ? void 0 : r[n] }, n++;
      break;
    }
    case "stringChunk": {
      yield i;
      break;
    }
    case "parameterTuple": {
      if (n >= t.length) throw new Error(`Malformed query template. Fragments attempt to read over ${t.length} parameters.`);
      let o = t[n];
      yield { ...i, value: Array.isArray(o) ? o : [o], argType: r == null ? void 0 : r[n] }, n++;
      break;
    }
    case "parameterTupleList": {
      if (n >= t.length) throw new Error(`Malformed query template. Fragments attempt to read over ${t.length} parameters.`);
      let o = t[n];
      if (!Array.isArray(o)) throw new Error("Malformed query template. Tuple list expected.");
      if (o.length === 0) throw new Error("Malformed query template. Tuple list cannot be empty.");
      for (let s of o) if (!Array.isArray(s)) throw new Error("Malformed query template. Tuple expected.");
      yield { ...i, value: o, argType: r == null ? void 0 : r[n] }, n++;
      break;
    }
  }
}
function* aa(e9) {
  switch (e9.type) {
    case "parameter":
      yield e9.value;
      break;
    case "stringChunk":
      break;
    case "parameterTuple":
      yield* e9.value;
      break;
    case "parameterTupleList":
      for (let t of e9.value) yield* t;
      break;
  }
}
function zp(e9, t, r) {
  let n = 0, i = 0;
  for (let s of Qn(e9, t, void 0)) {
    let a = 0;
    for (let l of aa(s)) a++;
    i = Math.max(i, a), n += a;
  }
  let o = [[]];
  for (let s of Qn(e9, t, void 0)) switch (s.type) {
    case "parameter": {
      for (let a of o) a.push(s.value);
      break;
    }
    case "stringChunk":
      break;
    case "parameterTuple": {
      let a = s.value.length, l = [];
      if (r && o.length === 1 && a === i && n > r && n - a < r) {
        let c = r - (n - a);
        l = Zp(s.value, c);
      } else l = [s.value];
      o = o.flatMap((c) => l.map((u) => [...c, u]));
      break;
    }
    case "parameterTupleList": {
      let a = s.value.reduce((p, y) => p + y.length, 0), l = [], c = [], u = 0;
      for (let p of s.value) r && o.length === 1 && a === i && c.length > 0 && n - a + u + p.length > r && (l.push(c), c = [], u = 0), c.push(p), u += p.length;
      c.length > 0 && l.push(c), o = o.flatMap((p) => l.map((y) => [...p, y]));
      break;
    }
  }
  return o;
}
function Zp(e9, t) {
  let r = [];
  for (let n = 0; n < e9.length; n += t) r.push(e9.slice(n, n + t));
  return r;
}
function la(e9) {
  return e9.rows.map((t) => t.reduce((r, n, i) => (r[e9.columnNames[i]] = n, r), {}));
}
function ca(e9) {
  return { columns: e9.columnNames, types: e9.columnTypes.map((t) => Yp(t)), rows: e9.rows.map((t) => t.map((r, n) => kt(r, e9.columnTypes[n]))) };
}
function kt(e9, t) {
  if (e9 === null) return null;
  switch (t) {
    case d.Int32:
      switch (typeof e9) {
        case "number":
          return Math.trunc(e9);
        case "string":
          return Math.trunc(Number(e9));
        default:
          throw new Error(`Cannot serialize value of type ${typeof e9} as Int32`);
      }
    case d.Int32Array:
      if (!Array.isArray(e9)) throw new Error(`Cannot serialize value of type ${typeof e9} as Int32Array`);
      return e9.map((r) => kt(r, d.Int32));
    case d.Int64:
      switch (typeof e9) {
        case "number":
          return BigInt(Math.trunc(e9));
        case "string":
          return e9;
        default:
          throw new Error(`Cannot serialize value of type ${typeof e9} as Int64`);
      }
    case d.Int64Array:
      if (!Array.isArray(e9)) throw new Error(`Cannot serialize value of type ${typeof e9} as Int64Array`);
      return e9.map((r) => kt(r, d.Int64));
    case d.Json:
      switch (typeof e9) {
        case "string":
          return JSON.parse(e9);
        default:
          throw new Error(`Cannot serialize value of type ${typeof e9} as Json`);
      }
    case d.JsonArray:
      if (!Array.isArray(e9)) throw new Error(`Cannot serialize value of type ${typeof e9} as JsonArray`);
      return e9.map((r) => kt(r, d.Json));
    case d.Boolean:
      switch (typeof e9) {
        case "boolean":
          return e9;
        case "string":
          return e9 === "true" || e9 === "1";
        case "number":
          return e9 === 1;
        default:
          throw new Error(`Cannot serialize value of type ${typeof e9} as Boolean`);
      }
    case d.BooleanArray:
      if (!Array.isArray(e9)) throw new Error(`Cannot serialize value of type ${typeof e9} as BooleanArray`);
      return e9.map((r) => kt(r, d.Boolean));
    default:
      return e9;
  }
}
function Yp(e9) {
  switch (e9) {
    case d.Int32:
      return "int";
    case d.Int64:
      return "bigint";
    case d.Float:
      return "float";
    case d.Double:
      return "double";
    case d.Text:
      return "string";
    case d.Enum:
      return "enum";
    case d.Bytes:
      return "bytes";
    case d.Boolean:
      return "bool";
    case d.Character:
      return "char";
    case d.Numeric:
      return "decimal";
    case d.Json:
      return "json";
    case d.Uuid:
      return "uuid";
    case d.DateTime:
      return "datetime";
    case d.Date:
      return "date";
    case d.Time:
      return "time";
    case d.Int32Array:
      return "int-array";
    case d.Int64Array:
      return "bigint-array";
    case d.FloatArray:
      return "float-array";
    case d.DoubleArray:
      return "double-array";
    case d.TextArray:
      return "string-array";
    case d.EnumArray:
      return "string-array";
    case d.BytesArray:
      return "bytes-array";
    case d.BooleanArray:
      return "bool-array";
    case d.CharacterArray:
      return "char-array";
    case d.NumericArray:
      return "decimal-array";
    case d.JsonArray:
      return "json-array";
    case d.UuidArray:
      return "uuid-array";
    case d.DateTimeArray:
      return "datetime-array";
    case d.DateArray:
      return "date-array";
    case d.TimeArray:
      return "time-array";
    case d.UnknownNumber:
      return "unknown";
    case d.Set:
      return "string";
    default:
      b(e9, `Unexpected column type: ${e9}`);
  }
}
function ua(e9, t, r) {
  if (!t.every((n) => Jn(e9, n))) {
    let n = Xp(e9, r), i = ed(r);
    throw new O(n, i, r.context);
  }
}
function Jn(e9, t) {
  switch (t.type) {
    case "rowCountEq":
      return Array.isArray(e9) ? e9.length === t.args : e9 === null ? t.args === 0 : t.args === 1;
    case "rowCountNeq":
      return Array.isArray(e9) ? e9.length !== t.args : e9 === null ? t.args !== 0 : t.args !== 1;
    case "affectedRowCountEq":
      return e9 === t.args;
    case "never":
      return false;
    default:
      b(t, `Unknown rule type: ${t.type}`);
  }
}
function Xp(e9, t) {
  switch (t.error_identifier) {
    case "RELATION_VIOLATION":
      return `The change you are trying to make would violate the required relation '${t.context.relation}' between the \`${t.context.modelA}\` and \`${t.context.modelB}\` models.`;
    case "MISSING_RECORD":
      return `An operation failed because it depends on one or more records that were required but not found. No record was found for ${t.context.operation}.`;
    case "MISSING_RELATED_RECORD": {
      let r = t.context.neededFor ? ` (needed to ${t.context.neededFor})` : "";
      return `An operation failed because it depends on one or more records that were required but not found. No '${t.context.model}' record${r} was found for ${t.context.operation} on ${t.context.relationType} relation '${t.context.relation}'.`;
    }
    case "INCOMPLETE_CONNECT_INPUT":
      return `An operation failed because it depends on one or more records that were required but not found. Expected ${t.context.expectedRows} records to be connected, found only ${Array.isArray(e9) ? e9.length : e9}.`;
    case "INCOMPLETE_CONNECT_OUTPUT":
      return `The required connected records were not found. Expected ${t.context.expectedRows} records to be connected after connect operation on ${t.context.relationType} relation '${t.context.relation}', found ${Array.isArray(e9) ? e9.length : e9}.`;
    case "RECORDS_NOT_CONNECTED":
      return `The records for relation \`${t.context.relation}\` between the \`${t.context.parent}\` and \`${t.context.child}\` models are not connected.`;
    default:
      b(t, `Unknown error identifier: ${t}`);
  }
}
function ed(e9) {
  switch (e9.error_identifier) {
    case "RELATION_VIOLATION":
      return "P2014";
    case "RECORDS_NOT_CONNECTED":
      return "P2017";
    case "INCOMPLETE_CONNECT_OUTPUT":
      return "P2018";
    case "MISSING_RECORD":
    case "MISSING_RELATED_RECORD":
    case "INCOMPLETE_CONNECT_INPUT":
      return "P2025";
    default:
      b(e9, `Unknown error identifier: ${e9}`);
  }
}
var Ot = (_g = class {
  constructor({ transactionManager: t, placeholderValues: r, onQuery: n, tracingHelper: i, serializer: o, rawSerializer: s, provider: a, connectionInfo: l, sqlCommenter: c }) {
    __privateAdd(this, _e7_instances);
    __privateAdd(this, _t4);
    __privateAdd(this, _e3);
    __privateAdd(this, _r2);
    __privateAdd(this, _n2, new Tr());
    __privateAdd(this, _l2);
    __privateAdd(this, _i3);
    __privateAdd(this, _s);
    __privateAdd(this, _o2);
    __privateAdd(this, _c3);
    __privateAdd(this, _a3);
    __privateSet(this, _t4, t), __privateSet(this, _e3, r), __privateSet(this, _r2, n), __privateSet(this, _l2, i), __privateSet(this, _i3, o), __privateSet(this, _s, s ?? o), __privateSet(this, _o2, a), __privateSet(this, _c3, l), __privateSet(this, _a3, c);
  }
  static forSql(t) {
    return new _g({ transactionManager: t.transactionManager, placeholderValues: t.placeholderValues, onQuery: t.onQuery, tracingHelper: t.tracingHelper, serializer: la, rawSerializer: ca, provider: t.provider, connectionInfo: t.connectionInfo, sqlCommenter: t.sqlCommenter });
  }
  async run(t, r) {
    let { value: n } = await this.interpretNode(t, r, __privateGet(this, _e3), __privateGet(this, _n2).snapshot()).catch((i) => Ve(i));
    return n;
  }
  async interpretNode(t, r, n, i) {
    switch (t.type) {
      case "value":
        return { value: H(t.args, n, i) };
      case "seq": {
        let o;
        for (let s of t.args) o = await this.interpretNode(s, r, n, i);
        return o ?? { value: void 0 };
      }
      case "get":
        return { value: n[t.args.name] };
      case "let": {
        let o = Object.create(n);
        for (let s of t.args.bindings) {
          let { value: a } = await this.interpretNode(s.expr, r, o, i);
          o[s.name] = a;
        }
        return this.interpretNode(t.args.expr, r, o, i);
      }
      case "getFirstNonEmpty": {
        for (let o of t.args.names) {
          let s = n[o];
          if (!pa(s)) return { value: s };
        }
        return { value: [] };
      }
      case "concat": {
        let o = await Promise.all(t.args.map((s) => this.interpretNode(s, r, n, i).then((a) => a.value)));
        return { value: o.length > 0 ? o.reduce((s, a) => s.concat(Wn(a)), []) : [] };
      }
      case "sum": {
        let o = await Promise.all(t.args.map((s) => this.interpretNode(s, r, n, i).then((a) => a.value)));
        return { value: o.length > 0 ? o.reduce((s, a) => z(s) + z(a)) : 0 };
      }
      case "execute": {
        let o = Hn(t.args, n, i, __privateMethod(this, _e7_instances, u_fn).call(this)), s = 0;
        for (let a of o) {
          let l = __privateMethod(this, _e7_instances, m_fn).call(this, a);
          s += await __privateMethod(this, _e7_instances, d_fn).call(this, l, r, () => r.executeRaw(l).catch((c) => t.args.type === "rawSql" ? yn(c) : Ve(c)));
        }
        return { value: s };
      }
      case "query": {
        let o = Hn(t.args, n, i, __privateMethod(this, _e7_instances, u_fn).call(this)), s;
        for (let a of o) {
          let l = __privateMethod(this, _e7_instances, m_fn).call(this, a), c = await __privateMethod(this, _e7_instances, d_fn).call(this, l, r, () => r.queryRaw(l).catch((u) => t.args.type === "rawSql" ? yn(u) : Ve(u)));
          s === void 0 ? s = c : (s.rows.push(...c.rows), s.lastInsertId = c.lastInsertId);
        }
        return { value: t.args.type === "rawSql" ? __privateGet(this, _s).call(this, s) : __privateGet(this, _i3).call(this, s), lastInsertId: s == null ? void 0 : s.lastInsertId };
      }
      case "reverse": {
        let { value: o, lastInsertId: s } = await this.interpretNode(t.args, r, n, i);
        return { value: Array.isArray(o) ? o.reverse() : o, lastInsertId: s };
      }
      case "unique": {
        let { value: o, lastInsertId: s } = await this.interpretNode(t.args, r, n, i);
        if (!Array.isArray(o)) return { value: o, lastInsertId: s };
        if (o.length > 1) throw new Error(`Expected zero or one element, got ${o.length}`);
        return { value: o[0] ?? null, lastInsertId: s };
      }
      case "required": {
        let { value: o, lastInsertId: s } = await this.interpretNode(t.args, r, n, i);
        if (pa(o)) throw new Error("Required value is empty");
        return { value: o, lastInsertId: s };
      }
      case "mapField": {
        let { value: o, lastInsertId: s } = await this.interpretNode(t.args.records, r, n, i);
        return { value: da(o, t.args.field), lastInsertId: s };
      }
      case "join": {
        let { value: o, lastInsertId: s } = await this.interpretNode(t.args.parent, r, n, i);
        if (o === null) return { value: null, lastInsertId: s };
        let a = await Promise.all(t.args.children.map(async (l) => ({ joinExpr: l, childRecords: (await this.interpretNode(l.child, r, n, i)).value })));
        return { value: td(o, a), lastInsertId: s };
      }
      case "transaction": {
        if (!__privateGet(this, _t4).enabled) return this.interpretNode(t.args, r, n, i);
        let o = __privateGet(this, _t4).manager, s = await o.startInternalTransaction(), a = await o.getTransaction(s, "query");
        try {
          let l = await this.interpretNode(t.args, a, n, i);
          return await o.commitTransaction(s.id), l;
        } catch (l) {
          throw await o.rollbackTransaction(s.id), l;
        }
      }
      case "dataMap": {
        let { value: o, lastInsertId: s } = await this.interpretNode(t.args.expr, r, n, i);
        return { value: Xo(o, t.args.structure, t.args.enums), lastInsertId: s };
      }
      case "validate": {
        let { value: o, lastInsertId: s } = await this.interpretNode(t.args.expr, r, n, i);
        return ua(o, t.args.rules, t.args), { value: o, lastInsertId: s };
      }
      case "if": {
        let { value: o } = await this.interpretNode(t.args.value, r, n, i);
        return Jn(o, t.args.rule) ? await this.interpretNode(t.args.then, r, n, i) : await this.interpretNode(t.args.else, r, n, i);
      }
      case "unit":
        return { value: void 0 };
      case "diff": {
        let { value: o } = await this.interpretNode(t.args.from, r, n, i), { value: s } = await this.interpretNode(t.args.to, r, n, i), a = (c) => c !== null ? He(Ar(c), t.args.fields) : null, l = new Set(Wn(s).map(a));
        return { value: Wn(o).filter((c) => !l.has(a(c))) };
      }
      case "process": {
        let { value: o, lastInsertId: s } = await this.interpretNode(t.args.expr, r, n, i);
        return { value: Pr(o, t.args.operations), lastInsertId: s };
      }
      case "initializeRecord": {
        let { lastInsertId: o } = await this.interpretNode(t.args.expr, r, n, i), s = {};
        for (let [a, l] of Object.entries(t.args.fields)) s[a] = rd(l, o, n, i);
        return { value: s, lastInsertId: o };
      }
      case "mapRecord": {
        let { value: o, lastInsertId: s } = await this.interpretNode(t.args.expr, r, n, i), a = o === null ? {} : Ar(o);
        for (let [l, c] of Object.entries(t.args.fields)) a[l] = nd(c, a[l], n, i);
        return { value: a, lastInsertId: s };
      }
      default:
        b(t, `Unexpected node type: ${t.type}`);
    }
  }
}, _t4 = new WeakMap(), _e3 = new WeakMap(), _r2 = new WeakMap(), _n2 = new WeakMap(), _l2 = new WeakMap(), _i3 = new WeakMap(), _s = new WeakMap(), _o2 = new WeakMap(), _c3 = new WeakMap(), _a3 = new WeakMap(), _e7_instances = new WeakSet(), u_fn = function() {
  var _a4;
  return ((_a4 = __privateGet(this, _c3)) == null ? void 0 : _a4.maxBindValues) !== void 0 ? __privateGet(this, _c3).maxBindValues : __privateMethod(this, _e7_instances, p_fn).call(this);
}, p_fn = function() {
  if (__privateGet(this, _o2) !== void 0) switch (__privateGet(this, _o2)) {
    case "cockroachdb":
    case "postgres":
    case "postgresql":
    case "prisma+postgres":
      return 32766;
    case "mysql":
      return 65535;
    case "sqlite":
      return 999;
    case "sqlserver":
      return 2098;
    case "mongodb":
      return;
    default:
      b(__privateGet(this, _o2), `Unexpected provider: ${__privateGet(this, _o2)}`);
  }
}, d_fn = function(t, r, n) {
  return fr({ query: t, execute: n, provider: __privateGet(this, _o2) ?? r.provider, tracingHelper: __privateGet(this, _l2), onQuery: __privateGet(this, _r2) });
}, m_fn = function(t) {
  if (!__privateGet(this, _a3) || __privateGet(this, _a3).plugins.length === 0) return t;
  let r = es(__privateGet(this, _a3).plugins, { query: __privateGet(this, _a3).queryInfo, sql: t.sql });
  return r ? { ...t, sql: ts(t.sql, r) } : t;
}, _g);
function pa(e9) {
  return Array.isArray(e9) ? e9.length === 0 : e9 == null;
}
function Wn(e9) {
  return Array.isArray(e9) ? e9 : [e9];
}
function z(e9) {
  if (typeof e9 == "number") return e9;
  if (typeof e9 == "string") return Number(e9);
  throw new Error(`Expected number, got ${typeof e9}`);
}
function Ar(e9) {
  if (typeof e9 == "object" && e9 !== null) return e9;
  throw new Error(`Expected object, got ${typeof e9}`);
}
function da(e9, t) {
  return Array.isArray(e9) ? e9.map((r) => da(r, t)) : typeof e9 == "object" && e9 !== null ? e9[t] ?? null : e9;
}
function td(e9, t) {
  for (let { joinExpr: r, childRecords: n } of t) {
    let i = r.on.map(([a]) => a), o = r.on.map(([, a]) => a), s = {};
    for (let a of Array.isArray(e9) ? e9 : [e9]) {
      let l = Ar(a), c = He(l, i);
      s[c] || (s[c] = []), s[c].push(l), r.isRelationUnique ? l[r.parentField] = null : l[r.parentField] = [];
    }
    for (let a of Array.isArray(n) ? n : [n]) {
      if (a === null) continue;
      let l = He(Ar(a), o);
      for (let c of s[l] ?? []) r.isRelationUnique ? c[r.parentField] = a : c[r.parentField].push(a);
    }
  }
  return e9;
}
function rd(e9, t, r, n) {
  switch (e9.type) {
    case "value":
      return H(e9.value, r, n);
    case "lastInsertId":
      return t;
    default:
      b(e9, `Unexpected field initializer type: ${e9.type}`);
  }
}
function nd(e9, t, r, n) {
  switch (e9.type) {
    case "set":
      return H(e9.value, r, n);
    case "add":
      return z(t) + z(H(e9.value, r, n));
    case "subtract":
      return z(t) - z(H(e9.value, r, n));
    case "multiply":
      return z(t) * z(H(e9.value, r, n));
    case "divide": {
      let i = z(t), o = z(H(e9.value, r, n));
      return o === 0 ? null : i / o;
    }
    default:
      b(e9, `Unexpected field operation type: ${e9.type}`);
  }
}
async function id() {
  return globalThis.crypto ?? await import("node:crypto");
}
async function ma() {
  return (await id()).randomUUID();
}
async function fa(e9, t) {
  return new Promise((r) => {
    e9.addEventListener(t, r, { once: true });
  });
}
var U = class extends O {
  constructor(t, r) {
    super("Transaction API error: " + t, "P2028", r);
    __publicField(this, "name", "TransactionManagerError");
  }
}, It = class extends U {
  constructor() {
    super("Transaction not found. Transaction ID is invalid, refers to an old closed transaction Prisma doesn't have information about anymore, or was obtained before disconnecting.");
  }
}, Sr = class extends U {
  constructor(t) {
    super(`Transaction already closed: A ${t} cannot be executed on a committed transaction.`);
  }
}, vr = class extends U {
  constructor(t) {
    super(`Transaction already closed: A ${t} cannot be executed on a transaction that was rolled back.`);
  }
}, Cr = class extends U {
  constructor() {
    super("Unable to start a transaction in the given time.");
  }
}, Rr = class extends U {
  constructor(t, { timeout: r, timeTaken: n }) {
    super(`A ${t} cannot be executed on an expired transaction. The timeout for this transaction was ${r} ms, however ${n} ms passed since the start of the transaction. Consider increasing the interactive transaction timeout or doing less work in the transaction.`, { operation: t, timeout: r, timeTaken: n });
  }
}, Je = class extends U {
  constructor(t) {
    super(`Internal Consistency Error: ${t}`);
  }
}, kr = class extends U {
  constructor(t) {
    super(`Invalid isolation level: ${t}`, { isolationLevel: t });
  }
};
var od = 100, We = M("prisma:client:transactionManager"), sd = () => ({ sql: "COMMIT", args: [], argTypes: [] }), ad = () => ({ sql: "ROLLBACK", args: [], argTypes: [] }), ld = () => ({ sql: '-- Implicit "COMMIT" query via underlying driver', args: [], argTypes: [] }), cd = () => ({ sql: '-- Implicit "ROLLBACK" query via underlying driver', args: [], argTypes: [] }), Ft = (_h = class {
  constructor({ driverAdapter: t, transactionOptions: r, tracingHelper: n, onQuery: i, provider: o }) {
    __privateAdd(this, _Ft_instances);
    __publicField(this, "transactions", /* @__PURE__ */ new Map());
    __publicField(this, "closedTransactions", []);
    __publicField(this, "driverAdapter");
    __publicField(this, "transactionOptions");
    __publicField(this, "tracingHelper");
    __privateAdd(this, _t5);
    __privateAdd(this, _e4);
    this.driverAdapter = t, this.transactionOptions = r, this.tracingHelper = n, __privateSet(this, _t5, i), __privateSet(this, _e4, o);
  }
  async startInternalTransaction(t) {
    let r = t !== void 0 ? __privateMethod(this, _Ft_instances, s_fn).call(this, t) : {};
    return await this.tracingHelper.runInChildSpan("start_transaction", () => __privateMethod(this, _Ft_instances, r_fn).call(this, r));
  }
  async startTransaction(t) {
    let r = t !== void 0 ? __privateMethod(this, _Ft_instances, s_fn).call(this, t) : this.transactionOptions;
    return await this.tracingHelper.runInChildSpan("start_transaction", () => __privateMethod(this, _Ft_instances, r_fn).call(this, r));
  }
  async commitTransaction(t) {
    return await this.tracingHelper.runInChildSpan("commit_transaction", async () => {
      let r = __privateMethod(this, _Ft_instances, n_fn).call(this, t, "commit");
      await __privateMethod(this, _Ft_instances, i_fn).call(this, r, "committed");
    });
  }
  async rollbackTransaction(t) {
    return await this.tracingHelper.runInChildSpan("rollback_transaction", async () => {
      let r = __privateMethod(this, _Ft_instances, n_fn).call(this, t, "rollback");
      await __privateMethod(this, _Ft_instances, i_fn).call(this, r, "rolled_back");
    });
  }
  async getTransaction(t, r) {
    let n = __privateMethod(this, _Ft_instances, n_fn).call(this, t.id, r);
    if (n.status === "closing" && (await n.closing, n = __privateMethod(this, _Ft_instances, n_fn).call(this, t.id, r)), !n.transaction) throw new It();
    return n.transaction;
  }
  async cancelAllTransactions() {
    await Promise.allSettled([...this.transactions.values()].map((t) => __privateMethod(this, _Ft_instances, i_fn).call(this, t, "rolled_back")));
  }
}, _t5 = new WeakMap(), _e4 = new WeakMap(), _Ft_instances = new WeakSet(), r_fn = async function(t) {
  var _a4;
  let r = { id: await ma(), status: "waiting", timer: void 0, timeout: t.timeout, startedAt: Date.now(), transaction: void 0 }, n = new AbortController(), i = ga(() => n.abort(), t.maxWait);
  (_a4 = i == null ? void 0 : i.unref) == null ? void 0 : _a4.call(i);
  let o = this.driverAdapter.startTransaction(t.isolationLevel).catch(Ve);
  switch (r.transaction = await Promise.race([o.finally(() => clearTimeout(i)), fa(n.signal, "abort").then(() => {
  })]), this.transactions.set(r.id, r), r.status) {
    case "waiting":
      if (n.signal.aborted) throw o.then((s) => s.rollback()).catch((s) => We("error in discarded transaction:", s)), await __privateMethod(this, _Ft_instances, i_fn).call(this, r, "timed_out"), new Cr();
      return r.status = "running", r.timer = __privateMethod(this, _Ft_instances, l_fn).call(this, r.id, t.timeout), { id: r.id };
    case "timed_out":
    case "running":
    case "committed":
    case "rolled_back":
      throw new Je(`Transaction in invalid state ${r.status} although it just finished startup.`);
    default:
      b(r.status, "Unknown transaction status.");
  }
}, n_fn = function(t, r) {
  let n = this.transactions.get(t);
  if (!n) {
    let i = this.closedTransactions.find((o) => o.id === t);
    if (i) switch (We("Transaction already closed.", { transactionId: t, status: i.status }), i.status) {
      case "closing":
      case "waiting":
      case "running":
        throw new Je("Active transaction found in closed transactions list.");
      case "committed":
        throw new Sr(r);
      case "rolled_back":
        throw new vr(r);
      case "timed_out":
        throw new Rr(r, { timeout: i.timeout, timeTaken: Date.now() - i.startedAt });
    }
    else throw We("Transaction not found.", t), new It();
  }
  if (["committed", "rolled_back", "timed_out"].includes(n.status)) throw new Je("Closed transaction found in active transactions map.");
  return n;
}, l_fn = function(t, r) {
  var _a4;
  let n = Date.now(), i = ga(async () => {
    We("Transaction timed out.", { transactionId: t, timeoutStartedAt: n, timeout: r });
    let o = this.transactions.get(t);
    o && ["running", "waiting"].includes(o.status) ? await __privateMethod(this, _Ft_instances, i_fn).call(this, o, "timed_out") : We("Transaction already committed or rolled back when timeout happened.", t);
  }, r);
  return (_a4 = i == null ? void 0 : i.unref) == null ? void 0 : _a4.call(i), i;
}, i_fn = async function(t, r) {
  let n = async () => {
    We("Closing transaction.", { transactionId: t.id, status: r });
    try {
      if (t.transaction && r === "committed") if (t.transaction.options.usePhantomQuery) await __privateMethod(this, _Ft_instances, o_fn).call(this, ld(), t.transaction, () => t.transaction.commit());
      else {
        let i = sd();
        await __privateMethod(this, _Ft_instances, o_fn).call(this, i, t.transaction, () => t.transaction.executeRaw(i)).then(() => t.transaction.commit(), (o) => {
          let s = () => Promise.reject(o);
          return t.transaction.rollback().then(s, s);
        });
      }
      else if (t.transaction) if (t.transaction.options.usePhantomQuery) await __privateMethod(this, _Ft_instances, o_fn).call(this, cd(), t.transaction, () => t.transaction.rollback());
      else {
        let i = ad();
        try {
          await __privateMethod(this, _Ft_instances, o_fn).call(this, i, t.transaction, () => t.transaction.executeRaw(i));
        } finally {
          await t.transaction.rollback();
        }
      }
    } finally {
      t.status = r, clearTimeout(t.timer), t.timer = void 0, this.transactions.delete(t.id), this.closedTransactions.push(t), this.closedTransactions.length > od && this.closedTransactions.shift();
    }
  };
  t.status === "closing" ? (await t.closing, __privateMethod(this, _Ft_instances, n_fn).call(this, t.id, r === "committed" ? "commit" : "rollback")) : await Object.assign(t, { status: "closing", reason: r, closing: n() }).closing;
}, s_fn = function(t) {
  if (!t.timeout) throw new U("timeout is required");
  if (!t.maxWait) throw new U("maxWait is required");
  if (t.isolationLevel === "SNAPSHOT") throw new kr(t.isolationLevel);
  return { ...t, timeout: t.timeout, maxWait: t.maxWait };
}, o_fn = function(t, r, n) {
  return fr({ query: t, execute: n, provider: __privateGet(this, _e4) ?? r.provider, tracingHelper: this.tracingHelper, onQuery: __privateGet(this, _t5) });
}, _h);
function ga(e9, t) {
  return t !== void 0 ? setTimeout(e9, t) : void 0;
}
var F = dist;
var Or = "7.2.0";
function ya(e9, t) {
  return { batch: e9, transaction: (t == null ? void 0 : t.kind) === "batch" ? { isolationLevel: t.options.isolationLevel } : void 0 };
}
function ha(e9) {
  return e9 ? e9.replace(/".*"/g, '"X"').replace(/[\s:\[]([+-]?([0-9]*[.])?[0-9]+)/g, (t) => `${t[0]}5`) : "";
}
function wa(e9) {
  return e9.split(`
`).map((t) => t.replace(/^\d{4}-[01]\d-[0-3]\dT[0-2]\d:[0-5]\d:[0-5]\d\.\d+([+-][0-2]\d:[0-5]\d|Z)\s*/, "").replace(/\+\d+\s*ms$/, "")).join(`
`);
}
var xa = V(Ii());
function ba({ title: e9, user: t = "prisma", repo: r = "prisma", template: n = "bug_report.yml", body: i }) {
  return (0, xa.default)({ user: t, repo: r, template: n, title: e9, body: i });
}
function Ea({ version: e9, binaryTarget: t, title: r, description: n, engineVersion: i, database: o, query: s }) {
  var _a4;
  let a = xi(6e3 - ((s == null ? void 0 : s.length) ?? 0)), l = wa(Se(a)), c = n ? `# Description
\`\`\`
${n}
\`\`\`` : "", u = Se(`Hi Prisma Team! My Prisma Client just crashed. This is the report:
## Versions

| Name            | Version            |
|-----------------|--------------------|
| Node            | ${(_a4 = process.version) == null ? void 0 : _a4.padEnd(19)}| 
| OS              | ${t == null ? void 0 : t.padEnd(19)}|
| Prisma Client   | ${e9 == null ? void 0 : e9.padEnd(19)}|
| Query Engine    | ${i == null ? void 0 : i.padEnd(19)}|
| Database        | ${o == null ? void 0 : o.padEnd(19)}|

${c}

## Logs
\`\`\`
${l}
\`\`\`

## Client Snippet
\`\`\`ts
// PLEASE FILL YOUR CODE SNIPPET HERE
\`\`\`

## Schema
\`\`\`prisma
// PLEASE ADD YOUR SCHEMA HERE IF POSSIBLE
\`\`\`

## Prisma Engine Query
\`\`\`
${s ? ha(s) : ""}
\`\`\`
`), p = ba({ title: r, body: u });
  return `${r}

This is a non-recoverable error which probably happens when the Prisma Query Engine has a panic.

${Ye(p)}

If you want the Prisma team to look into it, please open the link above 🙏
To increase the chance of success, please post your schema and a snippet of
how you used Prisma Client in the issue. 
`;
}
var Ir = (_i2 = class {
  constructor(t, r, n) {
    __privateAdd(this, _t6);
    __privateAdd(this, _e5);
    __privateAdd(this, _r3);
    __privateAdd(this, _n3);
    var _a4;
    __privateSet(this, _t6, t), __privateSet(this, _e5, r), __privateSet(this, _r3, n), __privateSet(this, _n3, (_a4 = r.getConnectionInfo) == null ? void 0 : _a4.call(r));
  }
  static async connect(t) {
    let r, n;
    try {
      r = await t.driverAdapterFactory.connect(), n = new Ft({ driverAdapter: r, transactionOptions: t.transactionOptions, tracingHelper: t.tracingHelper, onQuery: t.onQuery, provider: t.provider });
    } catch (i) {
      throw await (r == null ? void 0 : r.dispose()), i;
    }
    return new _i2(t, r, n);
  }
  getConnectionInfo() {
    let t = __privateGet(this, _n3) ?? { supportsRelationJoins: false };
    return Promise.resolve({ provider: __privateGet(this, _e5).provider, connectionInfo: t });
  }
  async execute({ plan: t, placeholderValues: r, transaction: n, batchIndex: i, queryInfo: o }) {
    let s = n ? await __privateGet(this, _r3).getTransaction(n, i !== void 0 ? "batch query" : "query") : __privateGet(this, _e5);
    return await Ot.forSql({ transactionManager: n ? { enabled: false } : { enabled: true, manager: __privateGet(this, _r3) }, placeholderValues: r, onQuery: __privateGet(this, _t6).onQuery, tracingHelper: __privateGet(this, _t6).tracingHelper, provider: __privateGet(this, _t6).provider, connectionInfo: __privateGet(this, _n3), sqlCommenter: __privateGet(this, _t6).sqlCommenters && { plugins: __privateGet(this, _t6).sqlCommenters, queryInfo: o } }).run(t, s);
  }
  async startTransaction(t) {
    return { ...await __privateGet(this, _r3).startTransaction(t), payload: void 0 };
  }
  async commitTransaction(t) {
    await __privateGet(this, _r3).commitTransaction(t.id);
  }
  async rollbackTransaction(t) {
    await __privateGet(this, _r3).rollbackTransaction(t.id);
  }
  async disconnect() {
    try {
      await __privateGet(this, _r3).cancelAllTransactions();
    } finally {
      await __privateGet(this, _e5).dispose();
    }
  }
  apiKey() {
    return null;
  }
}, _t6 = new WeakMap(), _e5 = new WeakMap(), _r3 = new WeakMap(), _n3 = new WeakMap(), _i2);
var Ca = dist;
var Fr = /^[\u0009\u0020-\u007E\u0080-\u00FF]+$/;
function Ta(e9, t, r) {
  let n = {}, i = n.encode || encodeURIComponent;
  if (typeof i != "function") throw new TypeError("option encode is invalid");
  if (!Fr.test(e9)) throw new TypeError("argument name is invalid");
  let o = i(t);
  if (o && !Fr.test(o)) throw new TypeError("argument val is invalid");
  let s = e9 + "=" + o;
  if (n.maxAge !== void 0 && n.maxAge !== null) {
    let a = n.maxAge - 0;
    if (Number.isNaN(a) || !Number.isFinite(a)) throw new TypeError("option maxAge is invalid");
    s += "; Max-Age=" + Math.floor(a);
  }
  if (n.domain) {
    if (!Fr.test(n.domain)) throw new TypeError("option domain is invalid");
    s += "; Domain=" + n.domain;
  }
  if (n.path) {
    if (!Fr.test(n.path)) throw new TypeError("option path is invalid");
    s += "; Path=" + n.path;
  }
  if (n.expires) {
    if (!pd(n.expires) || Number.isNaN(n.expires.valueOf())) throw new TypeError("option expires is invalid");
    s += "; Expires=" + n.expires.toUTCString();
  }
  if (n.httpOnly && (s += "; HttpOnly"), n.secure && (s += "; Secure"), n.priority) switch (typeof n.priority == "string" ? n.priority.toLowerCase() : n.priority) {
    case "low": {
      s += "; Priority=Low";
      break;
    }
    case "medium": {
      s += "; Priority=Medium";
      break;
    }
    case "high": {
      s += "; Priority=High";
      break;
    }
    default:
      throw new TypeError("option priority is invalid");
  }
  if (n.sameSite) switch (typeof n.sameSite == "string" ? n.sameSite.toLowerCase() : n.sameSite) {
    case true: {
      s += "; SameSite=Strict";
      break;
    }
    case "lax": {
      s += "; SameSite=Lax";
      break;
    }
    case "strict": {
      s += "; SameSite=Strict";
      break;
    }
    case "none": {
      s += "; SameSite=None";
      break;
    }
    default:
      throw new TypeError("option sameSite is invalid");
  }
  return n.partitioned && (s += "; Partitioned"), s;
}
function pd(e9) {
  return Object.prototype.toString.call(e9) === "[object Date]" || e9 instanceof Date;
}
function Pa(e9, t) {
  let r = (e9 || "").split(";").filter((l) => typeof l == "string" && !!l.trim()), n = r.shift() || "", i = dd(n), o = i.name, s = i.value;
  try {
    s = (t == null ? void 0 : t.decode) === false ? s : ((t == null ? void 0 : t.decode) || decodeURIComponent)(s);
  } catch {
  }
  let a = { name: o, value: s };
  for (let l of r) {
    let c = l.split("="), u = (c.shift() || "").trimStart().toLowerCase(), p = c.join("=");
    switch (u) {
      case "expires": {
        a.expires = new Date(p);
        break;
      }
      case "max-age": {
        a.maxAge = Number.parseInt(p, 10);
        break;
      }
      case "secure": {
        a.secure = true;
        break;
      }
      case "httponly": {
        a.httpOnly = true;
        break;
      }
      case "samesite": {
        a.sameSite = p;
        break;
      }
      default:
        a[u] = p;
    }
  }
  return a;
}
function dd(e9) {
  let t = "", r = "", n = e9.split("=");
  return n.length > 1 ? (t = n.shift(), r = n.join("=")) : r = e9, { name: t, value: r };
}
var Mr = class extends Error {
  constructor(t, r) {
    super(t);
    __publicField(this, "clientVersion");
    __publicField(this, "cause");
    this.clientVersion = r.clientVersion, this.cause = r.cause;
  }
  get [Symbol.toStringTag]() {
    return this.name;
  }
};
var Dr = class extends Mr {
  constructor(t, r) {
    super(t, r);
    __publicField(this, "isRetryable");
    this.isRetryable = r.isRetryable ?? true;
  }
};
function Aa(e9, t) {
  return { ...e9, isRetryable: t };
}
var Ee = class extends Dr {
  constructor(t, r) {
    super(t, Aa(r, false));
    __publicField(this, "name", "InvalidDatasourceError");
    __publicField(this, "code", "P6001");
  }
};
at(Ee, "InvalidDatasourceError");
function Sa(e9) {
  let t = { clientVersion: e9.clientVersion }, r;
  try {
    r = new URL(e9.accelerateUrl);
  } catch (l) {
    let c = l.message;
    throw new Ee(`Error validating \`accelerateUrl\`, the URL cannot be parsed, reason: ${c}`, t);
  }
  let { protocol: n, searchParams: i } = r;
  if (n !== "prisma:" && n !== Ut) throw new Ee("Error validating `accelerateUrl`: the URL must start with the protocol `prisma://` or `prisma+postgres://`", t);
  let o = i.get("api_key");
  if (o === null || o.length < 1) throw new Ee("Error validating `accelerateUrl`: the URL must contain a valid API key", t);
  let s = Wr(r) ? "http:" : "https:";
  process.env.TEST_CLIENT_ENGINE_REMOTE_EXECUTOR && r.searchParams.has("use_http") && (s = "http:");
  let a = new URL(r.href.replace(n, s));
  return { apiKey: o, url: a };
}
var va = V(Ti()), Nr = (_j = class {
  constructor({ apiKey: t, tracingHelper: r, logLevel: n, logQueries: i, engineHash: o }) {
    __privateAdd(this, _Nr_instances);
    __publicField(this, "apiKey");
    __publicField(this, "tracingHelper");
    __publicField(this, "logLevel");
    __publicField(this, "logQueries");
    __publicField(this, "engineHash");
    this.apiKey = t, this.tracingHelper = r, this.logLevel = n, this.logQueries = i, this.engineHash = o;
  }
  build({ traceparent: t, transactionId: r } = {}) {
    let n = { Accept: "application/json", Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json", "Prisma-Engine-Hash": this.engineHash, "Prisma-Engine-Version": va.enginesVersion };
    this.tracingHelper.isEnabled() && (n.traceparent = t ?? this.tracingHelper.getTraceParent()), r && (n["X-Transaction-Id"] = r);
    let i = __privateMethod(this, _Nr_instances, t_fn).call(this);
    return i.length > 0 && (n["X-Capture-Telemetry"] = i.join(", ")), n;
  }
}, _Nr_instances = new WeakSet(), t_fn = function() {
  let t = [];
  return this.tracingHelper.isEnabled() && t.push("tracing"), this.logLevel && t.push(this.logLevel), this.logQueries && t.push("query"), t;
}, _j);
function md(e9) {
  return e9[0] * 1e3 + e9[1] / 1e6;
}
function Gn(e9) {
  return new Date(md(e9));
}
var Ra = M("prisma:client:clientEngine:remoteExecutor"), _r = (_k = class {
  constructor(t) {
    __privateAdd(this, __r_instances);
    __privateAdd(this, _t7);
    __privateAdd(this, _e6);
    __privateAdd(this, _r4);
    __privateAdd(this, _n4);
    __privateAdd(this, _l3);
    __privateAdd(this, _i4);
    __privateSet(this, _t7, t.clientVersion), __privateSet(this, _n4, t.logEmitter), __privateSet(this, _l3, t.tracingHelper), __privateSet(this, _i4, t.sqlCommenters);
    let { url: r, apiKey: n } = Sa({ clientVersion: t.clientVersion, accelerateUrl: t.accelerateUrl });
    __privateSet(this, _r4, new Kn(r)), __privateSet(this, _e6, new Nr({ apiKey: n, engineHash: t.clientVersion, logLevel: t.logLevel, logQueries: t.logQueries, tracingHelper: t.tracingHelper }));
  }
  async getConnectionInfo() {
    return await __privateMethod(this, __r_instances, s_fn2).call(this, { path: "/connection-info", method: "GET" });
  }
  async execute({ plan: t, placeholderValues: r, batchIndex: n, model: i, operation: o, transaction: s, customFetch: a, queryInfo: l }) {
    var _a4;
    let c = l && ((_a4 = __privateGet(this, _i4)) == null ? void 0 : _a4.length) ? mr(__privateGet(this, _i4), { query: l }) : void 0;
    return (await __privateMethod(this, __r_instances, s_fn2).call(this, { path: s ? `/transaction/${s.id}/query` : "/query", method: "POST", body: { model: i, operation: o, plan: t, params: r, comments: c && Object.keys(c).length > 0 ? c : void 0 }, batchRequestIdx: n, fetch: a })).data;
  }
  async startTransaction(t) {
    return { ...await __privateMethod(this, __r_instances, s_fn2).call(this, { path: "/transaction/start", method: "POST", body: t }), payload: void 0 };
  }
  async commitTransaction(t) {
    await __privateMethod(this, __r_instances, s_fn2).call(this, { path: `/transaction/${t.id}/commit`, method: "POST" });
  }
  async rollbackTransaction(t) {
    await __privateMethod(this, __r_instances, s_fn2).call(this, { path: `/transaction/${t.id}/rollback`, method: "POST" });
  }
  disconnect() {
    return Promise.resolve();
  }
  apiKey() {
    return __privateGet(this, _e6).apiKey;
  }
}, _t7 = new WeakMap(), _e6 = new WeakMap(), _r4 = new WeakMap(), _n4 = new WeakMap(), _l3 = new WeakMap(), _i4 = new WeakMap(), __r_instances = new WeakSet(), s_fn2 = async function({ path: t, method: r, body: n, fetch: i = globalThis.fetch, batchRequestIdx: o }) {
  let s = await __privateGet(this, _r4).request({ method: r, path: t, headers: __privateGet(this, _e6).build(), body: n, fetch: i });
  s.ok || await __privateMethod(this, __r_instances, o_fn2).call(this, s, o);
  let a = await s.json();
  return typeof a.extensions == "object" && a.extensions !== null && __privateMethod(this, __r_instances, c_fn).call(this, a.extensions), a;
}, o_fn2 = async function(t, r) {
  let n = t.headers.get("Prisma-Error-Code"), i = await t.text(), o, s = i;
  try {
    o = JSON.parse(i);
  } catch {
    o = {};
  }
  typeof o.code == "string" && (n = o.code), typeof o.error == "string" ? s = o.error : typeof o.message == "string" ? s = o.message : typeof o.InvalidRequestError == "object" && o.InvalidRequestError !== null && typeof o.InvalidRequestError.reason == "string" && (s = o.InvalidRequestError.reason), s = s || `HTTP ${t.status}: ${t.statusText}`;
  let a = typeof o.meta == "object" && o.meta !== null ? o.meta : o;
  throw new Ca.PrismaClientKnownRequestError(s, { clientVersion: __privateGet(this, _t7), code: n ?? "P6000", batchRequestIdx: r, meta: a });
}, c_fn = function(t) {
  if (t.logs) for (let r of t.logs) __privateMethod(this, __r_instances, a_fn).call(this, r);
  t.spans && __privateGet(this, _l3).dispatchEngineSpans(t.spans);
}, a_fn = function(t) {
  switch (t.level) {
    case "debug":
    case "trace":
      Ra(t);
      break;
    case "error":
    case "warn":
    case "info": {
      __privateGet(this, _n4).emit(t.level, { timestamp: Gn(t.timestamp), message: t.attributes.message ?? "", target: t.target ?? "RemoteExecutor" });
      break;
    }
    case "query": {
      __privateGet(this, _n4).emit("query", { query: t.attributes.query ?? "", timestamp: Gn(t.timestamp), duration: t.attributes.duration_ms ?? 0, params: t.attributes.params ?? "", target: t.target ?? "RemoteExecutor" });
      break;
    }
    default:
      throw new Error(`Unexpected log level: ${t.level}`);
  }
}, _k), Kn = (_l4 = class {
  constructor(t) {
    __privateAdd(this, _Kn_instances);
    __privateAdd(this, _t8);
    __privateAdd(this, _e7);
    __privateAdd(this, _r5);
    __privateSet(this, _t8, t), __privateSet(this, _e7, /* @__PURE__ */ new Map());
  }
  async request({ method: t, path: r, headers: n, body: i, fetch: o }) {
    let s = new URL(r, __privateGet(this, _t8)), a = __privateMethod(this, _Kn_instances, n_fn2).call(this, s);
    a && (n.Cookie = a), __privateGet(this, _r5) && (n["Accelerate-Query-Engine-Jwt"] = __privateGet(this, _r5));
    let l = await o(s.href, { method: t, body: i !== void 0 ? JSON.stringify(i) : void 0, headers: n });
    return Ra(t, s, l.status, l.statusText), __privateSet(this, _r5, l.headers.get("Accelerate-Query-Engine-Jwt") ?? void 0), __privateMethod(this, _Kn_instances, l_fn2).call(this, s, l), l;
  }
}, _t8 = new WeakMap(), _e7 = new WeakMap(), _r5 = new WeakMap(), _Kn_instances = new WeakSet(), n_fn2 = function(t) {
  let r = [], n = /* @__PURE__ */ new Date();
  for (let [i, o] of __privateGet(this, _e7)) {
    if (o.expires && o.expires < n) {
      __privateGet(this, _e7).delete(i);
      continue;
    }
    let s = o.domain ?? t.hostname, a = o.path ?? "/";
    t.hostname.endsWith(s) && t.pathname.startsWith(a) && r.push(Ta(o.name, o.value));
  }
  return r.length > 0 ? r.join("; ") : void 0;
}, l_fn2 = function(t, r) {
  var _a4, _b2;
  let n = ((_b2 = (_a4 = r.headers).getSetCookie) == null ? void 0 : _b2.call(_a4)) || [];
  if (n.length === 0) {
    let i = r.headers.get("Set-Cookie");
    i && n.push(i);
  }
  for (let i of n) {
    let o = Pa(i), s = o.domain ?? t.hostname, a = o.path ?? "/", l = `${s}:${a}:${o.name}`;
    __privateGet(this, _e7).set(l, { name: o.name, value: o.value, domain: s, path: a, expires: o.expires });
  }
}, _l4);
var Zn = dist, zn = {}, ka = { async loadQueryCompiler(e9) {
  let { clientVersion: t, compilerWasm: r } = e9;
  if (r === void 0) throw new Zn.PrismaClientInitializationError("WASM query compiler was unexpectedly `undefined`", t);
  let n;
  return e9.activeProvider === void 0 || zn[e9.activeProvider] === void 0 ? (n = (async () => {
    let i = await r.getRuntime(), o = await r.getQueryCompilerWasmModule();
    if (o == null) throw new Zn.PrismaClientInitializationError("The loaded wasm module was unexpectedly `undefined` or `null` once loaded", t);
    let s = { "./query_compiler_bg.js": i }, a = new WebAssembly.Instance(o, s), l = a.exports.__wbindgen_start;
    return i.__wbg_set_wasm(a.exports), l(), i.QueryCompiler;
  })(), e9.activeProvider !== void 0 && (zn[e9.activeProvider] = n)) : n = zn[e9.activeProvider], await n;
} };
var fd = "P2038", Mt = M("prisma:client:clientEngine"), Ia = globalThis;
Ia.PRISMA_WASM_PANIC_REGISTRY = { set_message(e9) {
  throw new F.PrismaClientRustPanicError(e9, Or);
} };
var Dt = (_m = class {
  constructor(t, r) {
    __privateAdd(this, _Dt_instances);
    __publicField(this, "name", "ClientEngine");
    __privateAdd(this, _t9);
    __privateAdd(this, _e8, { type: "disconnected" });
    __privateAdd(this, _r6);
    __privateAdd(this, _n5);
    __publicField(this, "config");
    __publicField(this, "datamodel");
    __publicField(this, "logEmitter");
    __publicField(this, "logQueries");
    __publicField(this, "logLevel");
    __publicField(this, "tracingHelper");
    __privateAdd(this, _l5);
    if (t.accelerateUrl !== void 0) __privateSet(this, _n5, { remote: true, accelerateUrl: t.accelerateUrl });
    else if (t.adapter) __privateSet(this, _n5, { remote: false, driverAdapterFactory: t.adapter }), Mt("Using driver adapter: %O", t.adapter);
    else throw new F.PrismaClientInitializationError("Missing configured driver adapter. Engine type `client` requires an active driver adapter. Please check your PrismaClient initialization code.", t.clientVersion, fd);
    __privateSet(this, _r6, r ?? ka), this.config = t, this.logQueries = t.logQueries ?? false, this.logLevel = t.logLevel ?? "error", this.logEmitter = t.logEmitter, this.datamodel = t.inlineSchema, this.tracingHelper = t.tracingHelper, t.enableDebugLogs && (this.logLevel = "debug"), this.logQueries && __privateSet(this, _l5, (n) => {
      this.logEmitter.emit("query", { ...n, params: bt(n.params), target: "ClientEngine" });
    });
  }
  onBeforeExit() {
    throw new Error('"beforeExit" hook is not applicable to the client engine, it is only relevant and implemented for the binary engine. Please add your event listener to the `process` object directly instead.');
  }
  async start() {
    await __privateMethod(this, _Dt_instances, i_fn2).call(this);
  }
  async stop() {
    switch (__privateGet(this, _e8).type) {
      case "disconnected":
        return;
      case "connecting":
        return await __privateGet(this, _e8).promise, await this.stop();
      case "connected": {
        let t = __privateGet(this, _e8).engine, r = this.tracingHelper.runInChildSpan("disconnect", async () => {
          try {
            await t.executor.disconnect(), t.queryCompiler.free();
          } finally {
            __privateSet(this, _e8, { type: "disconnected" });
          }
        });
        return __privateSet(this, _e8, { type: "disconnecting", promise: r }), await r;
      }
      case "disconnecting":
        return await __privateGet(this, _e8).promise;
    }
  }
  version() {
    return "unknown";
  }
  async transaction(t, r, n) {
    let i, { executor: o } = await __privateMethod(this, _Dt_instances, i_fn2).call(this);
    try {
      if (t === "start") {
        let s = n;
        i = await o.startTransaction({ ...s, isolationLevel: __privateMethod(this, _Dt_instances, d_fn2).call(this, s.isolationLevel) });
      } else if (t === "commit") {
        let s = n;
        await o.commitTransaction(s);
      } else if (t === "rollback") {
        let s = n;
        await o.rollbackTransaction(s);
      } else X(t, "Invalid transaction action.");
    } catch (s) {
      throw __privateMethod(this, _Dt_instances, a_fn2).call(this, s);
    }
    return i ? { id: i.id, payload: void 0 } : void 0;
  }
  async request(t, { interactiveTransaction: r, customDataProxyFetch: n }) {
    Mt("sending request");
    let i = JSON.stringify(t), { executor: o, queryCompiler: s } = await __privateMethod(this, _Dt_instances, i_fn2).call(this).catch((l) => {
      throw __privateMethod(this, _Dt_instances, a_fn2).call(this, l, i);
    }), a;
    try {
      a = __privateMethod(this, _Dt_instances, p_fn2).call(this, () => __privateMethod(this, _Dt_instances, m_fn2).call(this, { queries: [t], execute: () => s.compile(i) }));
    } catch (l) {
      throw __privateMethod(this, _Dt_instances, u_fn2).call(this, l);
    }
    try {
      Mt("query plan created", a);
      let l = {}, c = await o.execute({ plan: a, model: t.modelName, operation: t.action, placeholderValues: l, transaction: r, batchIndex: void 0, customFetch: n == null ? void 0 : n(globalThis.fetch), queryInfo: { type: "single", modelName: t.modelName, action: t.action, query: t.query } });
      return Mt("query plan executed"), { data: { [t.action]: c } };
    } catch (l) {
      throw __privateMethod(this, _Dt_instances, a_fn2).call(this, l, i);
    }
  }
  async requestBatch(t, { transaction: r, customDataProxyFetch: n }) {
    if (t.length === 0) return [];
    let i = t[0].action, o = t[0].modelName, s = JSON.stringify(ya(t, r)), { executor: a, queryCompiler: l } = await __privateMethod(this, _Dt_instances, i_fn2).call(this).catch((u) => {
      throw __privateMethod(this, _Dt_instances, a_fn2).call(this, u, s);
    }), c;
    try {
      c = __privateMethod(this, _Dt_instances, p_fn2).call(this, () => __privateMethod(this, _Dt_instances, m_fn2).call(this, { queries: t, execute: () => l.compileBatch(s) }));
    } catch (u) {
      throw __privateMethod(this, _Dt_instances, u_fn2).call(this, u);
    }
    try {
      let u;
      (r == null ? void 0 : r.kind) === "itx" && (u = r.options);
      let p = {};
      switch (c.type) {
        case "multi": {
          if ((r == null ? void 0 : r.kind) !== "itx") {
            let g = (r == null ? void 0 : r.options.isolationLevel) ? { ...this.config.transactionOptions, isolationLevel: r.options.isolationLevel } : this.config.transactionOptions;
            u = await this.transaction("start", {}, g);
          }
          let y = [], h = false;
          for (let [g, E] of c.plans.entries()) try {
            let C = await a.execute({ plan: E, placeholderValues: p, model: t[g].modelName, operation: t[g].action, batchIndex: g, transaction: u, customFetch: n == null ? void 0 : n(globalThis.fetch), queryInfo: { type: "single", ...t[g] } });
            y.push({ data: { [t[g].action]: C } });
          } catch (C) {
            y.push(C), h = true;
            break;
          }
          return u !== void 0 && (r == null ? void 0 : r.kind) !== "itx" && (h ? await this.transaction("rollback", {}, u) : await this.transaction("commit", {}, u)), y;
        }
        case "compacted": {
          if (!t.every((g) => g.action === i && g.modelName === o)) {
            let g = t.map((C) => C.action).join(", "), E = t.map((C) => C.modelName).join(", ");
            throw new Error(`Internal error: All queries in a compacted batch must have the same action and model name, but received actions: [${g}] and model names: [${E}]. This indicates a bug in the client. Please report this issue to the Prisma team with your query details.`);
          }
          if (o === void 0) throw new Error("Internal error: A compacted batch cannot contain raw queries. This indicates a bug in the client. Please report this issue to the Prisma team with your query details.");
          let y = await a.execute({ plan: c.plan, placeholderValues: p, model: o, operation: i, batchIndex: void 0, transaction: u, customFetch: n == null ? void 0 : n(globalThis.fetch), queryInfo: { type: "compacted", action: i, modelName: o, queries: t } });
          return zo(y, c).map((g) => ({ data: { [i]: g } }));
        }
      }
    } catch (u) {
      throw __privateMethod(this, _Dt_instances, a_fn2).call(this, u, s);
    }
  }
  async apiKey() {
    let { executor: t } = await __privateMethod(this, _Dt_instances, i_fn2).call(this);
    return t.apiKey();
  }
}, _t9 = new WeakMap(), _e8 = new WeakMap(), _r6 = new WeakMap(), _n5 = new WeakMap(), _l5 = new WeakMap(), _Dt_instances = new WeakSet(), i_fn2 = async function() {
  switch (__privateGet(this, _e8).type) {
    case "disconnected": {
      let t = this.tracingHelper.runInChildSpan("connect", async () => {
        let r, n;
        try {
          r = await __privateMethod(this, _Dt_instances, s_fn3).call(this), n = await __privateMethod(this, _Dt_instances, o_fn3).call(this, r);
        } catch (o) {
          throw __privateSet(this, _e8, { type: "disconnected" }), n == null ? void 0 : n.free(), await (r == null ? void 0 : r.disconnect()), o;
        }
        let i = { executor: r, queryCompiler: n };
        return __privateSet(this, _e8, { type: "connected", engine: i }), i;
      });
      return __privateSet(this, _e8, { type: "connecting", promise: t }), await t;
    }
    case "connecting":
      return await __privateGet(this, _e8).promise;
    case "connected":
      return __privateGet(this, _e8).engine;
    case "disconnecting":
      return await __privateGet(this, _e8).promise, await __privateMethod(this, _Dt_instances, i_fn2).call(this);
  }
}, s_fn3 = async function() {
  return __privateGet(this, _n5).remote ? new _r({ clientVersion: this.config.clientVersion, accelerateUrl: __privateGet(this, _n5).accelerateUrl, logEmitter: this.logEmitter, logLevel: this.logLevel, logQueries: this.logQueries, tracingHelper: this.tracingHelper, sqlCommenters: this.config.sqlCommenters }) : await Ir.connect({ driverAdapterFactory: __privateGet(this, _n5).driverAdapterFactory, tracingHelper: this.tracingHelper, transactionOptions: { ...this.config.transactionOptions, isolationLevel: __privateMethod(this, _Dt_instances, d_fn2).call(this, this.config.transactionOptions.isolationLevel) }, onQuery: __privateGet(this, _l5), provider: this.config.activeProvider, sqlCommenters: this.config.sqlCommenters });
}, o_fn3 = async function(t) {
  let r = __privateGet(this, _t9);
  r === void 0 && (r = await __privateGet(this, _r6).loadQueryCompiler(this.config), __privateSet(this, _t9, r));
  let { provider: n, connectionInfo: i } = await t.getConnectionInfo();
  try {
    return __privateMethod(this, _Dt_instances, p_fn2).call(this, () => new r({ datamodel: this.datamodel, provider: n, connectionInfo: i }), void 0, false);
  } catch (o) {
    throw __privateMethod(this, _Dt_instances, c_fn2).call(this, o);
  }
}, c_fn2 = function(t) {
  if (t instanceof F.PrismaClientRustPanicError) return t;
  try {
    let r = JSON.parse(t.message);
    return new F.PrismaClientInitializationError(r.message, this.config.clientVersion, r.error_code);
  } catch {
    return t;
  }
}, a_fn2 = function(t, r) {
  var _a4;
  if (t instanceof F.PrismaClientInitializationError) return t;
  if (t.code === "GenericFailure" && ((_a4 = t.message) == null ? void 0 : _a4.startsWith("PANIC:"))) return new F.PrismaClientRustPanicError(Oa(this, t.message, r), this.config.clientVersion);
  if (t instanceof O) return new F.PrismaClientKnownRequestError(t.message, { code: t.code, meta: t.meta, clientVersion: this.config.clientVersion });
  try {
    let n = JSON.parse(t);
    return new F.PrismaClientUnknownRequestError(`${n.message}
${n.backtrace}`, { clientVersion: this.config.clientVersion });
  } catch {
    return t;
  }
}, u_fn2 = function(t) {
  return t instanceof F.PrismaClientRustPanicError ? t : typeof t.message == "string" && typeof t.code == "string" ? new F.PrismaClientKnownRequestError(t.message, { code: t.code, meta: t.meta, clientVersion: this.config.clientVersion }) : typeof t.message == "string" ? new F.PrismaClientUnknownRequestError(t.message, { clientVersion: this.config.clientVersion }) : t;
}, p_fn2 = function(t, r, n = true) {
  let i = Ia.PRISMA_WASM_PANIC_REGISTRY.set_message, o;
  commonjsGlobal.PRISMA_WASM_PANIC_REGISTRY.set_message = (s) => {
    o = s;
  };
  try {
    return t();
  } finally {
    if (commonjsGlobal.PRISMA_WASM_PANIC_REGISTRY.set_message = i, o) throw __privateSet(this, _t9, void 0), n && this.stop().catch((s) => Mt("failed to disconnect:", s)), new F.PrismaClientRustPanicError(Oa(this, o, r), this.config.clientVersion);
  }
}, d_fn2 = function(t) {
  switch (t) {
    case void 0:
      return;
    case "ReadUncommitted":
      return "READ UNCOMMITTED";
    case "ReadCommitted":
      return "READ COMMITTED";
    case "RepeatableRead":
      return "REPEATABLE READ";
    case "Serializable":
      return "SERIALIZABLE";
    case "Snapshot":
      return "SNAPSHOT";
    default:
      throw new F.PrismaClientKnownRequestError(`Inconsistent column data: Conversion failed: Invalid isolation level \`${t}\``, { code: "P2023", clientVersion: this.config.clientVersion, meta: { providedIsolationLevel: t } });
  }
}, m_fn2 = function({ queries: t, execute: r }) {
  return this.tracingHelper.runInChildSpan({ name: "compile", attributes: { models: t.map((n) => n.modelName).filter((n) => n !== void 0), actions: t.map((n) => n.action) } }, r);
}, _m);
function Oa(e9, t, r) {
  return Ea({ binaryTarget: void 0, title: t, version: e9.config.clientVersion, engineVersion: "unknown", database: e9.config.activeProvider, query: r });
}
function Fa(e9) {
  return new Dt(e9);
}
var Ma = (e9) => ({ command: e9 });
var Ua = dist;
var Da = (e9) => e9.strings.reduce((t, r, n) => `${t}@P${n}${r}`);
var La = dist;
function Ge(e9) {
  try {
    return Na(e9, "fast");
  } catch {
    return Na(e9, "slow");
  }
}
function Na(e9, t) {
  return JSON.stringify(e9.map((r) => $a(r, t)));
}
function $a(e9, t) {
  if (Array.isArray(e9)) return e9.map((r) => $a(r, t));
  if (typeof e9 == "bigint") return { prisma__type: "bigint", prisma__value: e9.toString() };
  if (ve(e9)) return { prisma__type: "date", prisma__value: e9.toJSON() };
  if (La.Decimal.isDecimal(e9)) return { prisma__type: "decimal", prisma__value: e9.toJSON() };
  if (Buffer.isBuffer(e9)) return { prisma__type: "bytes", prisma__value: e9.toString("base64") };
  if (gd(e9)) return { prisma__type: "bytes", prisma__value: Buffer.from(e9).toString("base64") };
  if (ArrayBuffer.isView(e9)) {
    let { buffer: r, byteOffset: n, byteLength: i } = e9;
    return { prisma__type: "bytes", prisma__value: Buffer.from(r, n, i).toString("base64") };
  }
  return typeof e9 == "object" && t === "slow" ? qa(e9) : e9;
}
function gd(e9) {
  return e9 instanceof ArrayBuffer || e9 instanceof SharedArrayBuffer ? true : typeof e9 == "object" && e9 !== null ? e9[Symbol.toStringTag] === "ArrayBuffer" || e9[Symbol.toStringTag] === "SharedArrayBuffer" : false;
}
function qa(e9) {
  if (typeof e9 != "object" || e9 === null) return e9;
  if (typeof e9.toJSON == "function") return e9.toJSON();
  if (Array.isArray(e9)) return e9.map(_a2);
  let t = {};
  for (let r of Object.keys(e9)) t[r] = _a2(e9[r]);
  return t;
}
function _a2(e9) {
  return typeof e9 == "bigint" ? e9.toString() : qa(e9);
}
var yd = /^(\s*alter\s)/i, Va = M("prisma:client");
function Yn(e9, t, r, n) {
  if (!(e9 !== "postgresql" && e9 !== "cockroachdb") && r.length > 0 && yd.exec(t)) throw new Error(`Running ALTER using ${n} is not supported
Using the example below you can still execute your query with Prisma, but please note that it is vulnerable to SQL injection attacks and requires you to take care of input sanitization.

Example:
  await prisma.$executeRawUnsafe(\`ALTER USER prisma WITH PASSWORD '\${password}'\`)

More Information: https://pris.ly/d/execute-raw
`);
}
var Xn = ({ clientMethod: e9, activeProvider: t }) => (r) => {
  let n = "", i;
  if (ar(r)) n = r.sql, i = { values: Ge(r.values), __prismaRawParameters__: true };
  else if (Array.isArray(r)) {
    let [o, ...s] = r;
    n = o, i = { values: Ge(s || []), __prismaRawParameters__: true };
  } else switch (t) {
    case "sqlite":
    case "mysql": {
      n = r.sql, i = { values: Ge(r.values), __prismaRawParameters__: true };
      break;
    }
    case "cockroachdb":
    case "postgresql":
    case "postgres": {
      n = r.text, i = { values: Ge(r.values), __prismaRawParameters__: true };
      break;
    }
    case "sqlserver": {
      n = Da(r), i = { values: Ge(r.values), __prismaRawParameters__: true };
      break;
    }
    default:
      throw new Error(`The ${t} provider does not support ${e9}`);
  }
  return (i == null ? void 0 : i.values) ? Va(`prisma.${e9}(${n}, ${i.values})`) : Va(`prisma.${e9}(${n})`), { query: n, parameters: i };
}, ja = { requestArgsToMiddlewareArgs(e9) {
  return [e9.strings, ...e9.values];
}, middlewareArgsToRequestArgs(e9) {
  let [t, ...r] = e9;
  return new Ua.Sql(t, r);
} }, Ba = { requestArgsToMiddlewareArgs(e9) {
  return [e9];
}, middlewareArgsToRequestArgs(e9) {
  return e9[0];
} };
function ei(e9) {
  return function(r, n) {
    let i, o = (s = e9) => {
      try {
        return s === void 0 || (s == null ? void 0 : s.kind) === "itx" ? i ?? (i = Qa(r(s))) : Qa(r(s));
      } catch (a) {
        return Promise.reject(a);
      }
    };
    return { get spec() {
      return n;
    }, then(s, a) {
      return o().then(s, a);
    }, catch(s) {
      return o().catch(s);
    }, finally(s) {
      return o().finally(s);
    }, requestTransaction(s) {
      let a = o(s);
      return a.requestTransaction ? a.requestTransaction(s) : a;
    }, [Symbol.toStringTag]: "PrismaPromise" };
  };
}
function Qa(e9) {
  return typeof e9.then == "function" ? e9 : Promise.resolve(e9);
}
var Ha = { version: "7.2.0" };
var wd = Ha.version.split(".")[0], xd = "PRISMA_INSTRUMENTATION", bd = `V${wd}_PRISMA_INSTRUMENTATION`, Ja = globalThis;
function Wa() {
  var _a4;
  let e9 = Ja[bd];
  return (e9 == null ? void 0 : e9.helper) ? e9.helper : (_a4 = Ja[xd]) == null ? void 0 : _a4.helper;
}
var Ed = { isEnabled() {
  return false;
}, getTraceParent() {
  return "00-10-10-00";
}, dispatchEngineSpans() {
}, getActiveContext() {
}, runInChildSpan(e9, t) {
  return t();
} }, ti = class {
  isEnabled() {
    return this.getTracingHelper().isEnabled();
  }
  getTraceParent(t) {
    return this.getTracingHelper().getTraceParent(t);
  }
  dispatchEngineSpans(t) {
    return this.getTracingHelper().dispatchEngineSpans(t);
  }
  getActiveContext() {
    return this.getTracingHelper().getActiveContext();
  }
  runInChildSpan(t, r) {
    return this.getTracingHelper().runInChildSpan(t, r);
  }
  getTracingHelper() {
    return Wa() ?? Ed;
  }
};
function Ga() {
  return new ti();
}
function Ka(e9, t = () => {
}) {
  let r, n = new Promise((i) => r = i);
  return { then(i) {
    return --e9 === 0 && r(t()), i == null ? void 0 : i(n);
  } };
}
function za(e9) {
  return typeof e9 == "string" ? e9 : e9.reduce((t, r) => {
    let n = typeof r == "string" ? r : r.level;
    return n === "query" ? t : t && (r === "info" || t === "info") ? "info" : n;
  }, void 0);
}
var Xa = dist;
function Za(e9) {
  if (e9.action !== "findUnique" && e9.action !== "findUniqueOrThrow") return;
  let t = [];
  return e9.modelName && t.push(e9.modelName), e9.query.arguments && t.push(ri(e9.query.arguments)), t.push(ri(e9.query.selection)), t.join("");
}
function ri(e9) {
  return `(${Object.keys(e9).sort().map((r) => {
    let n = e9[r];
    return typeof n == "object" && n !== null ? `(${r} ${ri(n)})` : r;
  }).join(" ")})`;
}
var Td = { aggregate: false, aggregateRaw: false, createMany: true, createManyAndReturn: true, createOne: true, deleteMany: true, deleteOne: true, executeRaw: true, findFirst: false, findFirstOrThrow: false, findMany: false, findRaw: false, findUnique: false, findUniqueOrThrow: false, groupBy: false, queryRaw: false, runCommandRaw: true, updateMany: true, updateManyAndReturn: true, updateOne: true, upsertOne: true };
function ni(e9) {
  return Td[e9];
}
var Lr = class {
  constructor(t) {
    __publicField(this, "batches");
    __publicField(this, "tickActive", false);
    this.options = t;
    this.batches = {};
  }
  request(t) {
    let r = this.options.batchBy(t);
    return r ? (this.batches[r] || (this.batches[r] = [], this.tickActive || (this.tickActive = true, process.nextTick(() => {
      this.dispatchBatches(), this.tickActive = false;
    }))), new Promise((n, i) => {
      this.batches[r].push({ request: t, resolve: n, reject: i });
    })) : this.options.singleLoader(t);
  }
  dispatchBatches() {
    for (let t in this.batches) {
      let r = this.batches[t];
      delete this.batches[t], r.length === 1 ? this.options.singleLoader(r[0].request).then((n) => {
        n instanceof Error ? r[0].reject(n) : r[0].resolve(n);
      }).catch((n) => {
        r[0].reject(n);
      }) : (r.sort((n, i) => this.options.batchOrder(n.request, i.request)), this.options.batchLoader(r.map((n) => n.request)).then((n) => {
        if (n instanceof Error) for (let i = 0; i < r.length; i++) r[i].reject(n);
        else for (let i = 0; i < r.length; i++) {
          let o = n[i];
          o instanceof Error ? r[i].reject(o) : r[i].resolve(o);
        }
      }).catch((n) => {
        for (let i = 0; i < r.length; i++) r[i].reject(n);
      }));
    }
  }
  get [Symbol.toStringTag]() {
    return "DataLoader";
  }
};
var Ya = dist;
function Te(e9, t) {
  if (t === null) return t;
  switch (e9) {
    case "bigint":
      return BigInt(t);
    case "bytes": {
      let { buffer: r, byteOffset: n, byteLength: i } = Buffer.from(t, "base64");
      return new Uint8Array(r, n, i);
    }
    case "decimal":
      return new Ya.Decimal(t);
    case "datetime":
    case "date":
      return new Date(t);
    case "time":
      return /* @__PURE__ */ new Date(`1970-01-01T${t}Z`);
    case "bigint-array":
      return t.map((r) => Te("bigint", r));
    case "bytes-array":
      return t.map((r) => Te("bytes", r));
    case "decimal-array":
      return t.map((r) => Te("decimal", r));
    case "datetime-array":
      return t.map((r) => Te("datetime", r));
    case "date-array":
      return t.map((r) => Te("date", r));
    case "time-array":
      return t.map((r) => Te("time", r));
    default:
      return t;
  }
}
function $r(e9) {
  let t = [], r = Pd(e9);
  for (let n = 0; n < e9.rows.length; n++) {
    let i = e9.rows[n], o = { ...r };
    for (let s = 0; s < i.length; s++) o[e9.columns[s]] = Te(e9.types[s], i[s]);
    t.push(o);
  }
  return t;
}
function Pd(e9) {
  let t = {};
  for (let r = 0; r < e9.columns.length; r++) t[e9.columns[r]] = null;
  return t;
}
var Ad = M("prisma:client:request_handler"), qr = class {
  constructor(t, r) {
    __publicField(this, "client");
    __publicField(this, "dataloader");
    __publicField(this, "logEmitter");
    this.logEmitter = r, this.client = t, this.dataloader = new Lr({ batchLoader: Vo(async ({ requests: n, customDataProxyFetch: i }) => {
      let { transaction: o, otelParentCtx: s } = n[0], a = n.map((p) => p.protocolQuery), l = this.client._tracingHelper.getTraceParent(s), c = n.some((p) => ni(p.protocolQuery.action));
      return (await this.client._engine.requestBatch(a, { traceparent: l, transaction: Sd(o), containsWrite: c, customDataProxyFetch: i })).map((p, y) => {
        if (p instanceof Error) return p;
        try {
          return this.mapQueryEngineResult(n[y], p);
        } catch (h) {
          return h;
        }
      });
    }), singleLoader: async (n) => {
      var _a4;
      let i = ((_a4 = n.transaction) == null ? void 0 : _a4.kind) === "itx" ? el(n.transaction) : void 0, o = await this.client._engine.request(n.protocolQuery, { traceparent: this.client._tracingHelper.getTraceParent(), interactiveTransaction: i, isWrite: ni(n.protocolQuery.action), customDataProxyFetch: n.customDataProxyFetch });
      return this.mapQueryEngineResult(n, o);
    }, batchBy: (n) => {
      var _a4;
      return ((_a4 = n.transaction) == null ? void 0 : _a4.id) ? `transaction-${n.transaction.id}` : Za(n.protocolQuery);
    }, batchOrder(n, i) {
      var _a4, _b2;
      return ((_a4 = n.transaction) == null ? void 0 : _a4.kind) === "batch" && ((_b2 = i.transaction) == null ? void 0 : _b2.kind) === "batch" ? n.transaction.index - i.transaction.index : 0;
    } });
  }
  async request(t) {
    try {
      return await this.dataloader.request(t);
    } catch (r) {
      let { clientMethod: n, callsite: i, transaction: o, args: s, modelName: a } = t;
      this.handleAndLogRequestError({ error: r, clientMethod: n, callsite: i, transaction: o, args: s, modelName: a, globalOmit: t.globalOmit });
    }
  }
  mapQueryEngineResult({ dataPath: t, unpacker: r }, n) {
    let i = n == null ? void 0 : n.data, o = this.unpack(i, t, r);
    return process.env.PRISMA_CLIENT_GET_TIME ? { data: o } : o;
  }
  handleAndLogRequestError(t) {
    try {
      this.handleRequestError(t);
    } catch (r) {
      throw this.logEmitter && this.logEmitter.emit("error", { message: r.message, target: t.clientMethod, timestamp: /* @__PURE__ */ new Date() }), r;
    }
  }
  handleRequestError({ error: t, clientMethod: r, callsite: n, transaction: i, args: o, modelName: s, globalOmit: a }) {
    if (Ad(t), vd(t, i)) throw t;
    if (t instanceof w.PrismaClientKnownRequestError && Cd(t)) {
      let c = tl(t.meta);
      tr({ args: o, errors: [c], callsite: n, errorFormat: this.client._errorFormat, originalMethod: r, clientVersion: this.client._clientVersion, globalOmit: a });
    }
    let l = t.message;
    if (n && (l = Wt({ callsite: n, originalMethod: r, isPanic: t.isPanic, showColors: this.client._errorFormat === "pretty", message: l })), l = this.sanitizeMessage(l), t.code) {
      let c = s ? { modelName: s, ...t.meta } : t.meta;
      throw new w.PrismaClientKnownRequestError(l, { code: t.code, clientVersion: this.client._clientVersion, meta: c, batchRequestIdx: t.batchRequestIdx });
    } else {
      if (t.isPanic) throw new w.PrismaClientRustPanicError(l, this.client._clientVersion);
      if (t instanceof w.PrismaClientUnknownRequestError) throw new w.PrismaClientUnknownRequestError(l, { clientVersion: this.client._clientVersion, batchRequestIdx: t.batchRequestIdx });
      if (t instanceof w.PrismaClientInitializationError) throw new w.PrismaClientInitializationError(l, this.client._clientVersion);
      if (t instanceof w.PrismaClientRustPanicError) throw new w.PrismaClientRustPanicError(l, this.client._clientVersion);
    }
    throw t.clientVersion = this.client._clientVersion, t;
  }
  sanitizeMessage(t) {
    return this.client._errorFormat && this.client._errorFormat !== "pretty" ? Se(t) : t;
  }
  unpack(t, r, n) {
    if (!t || (t.data && (t = t.data), !t)) return t;
    let i = Object.keys(t)[0], o = Object.values(t)[0], s = r.filter((c) => c !== "select" && c !== "include"), a = un(o, s), l = i === "queryRaw" ? $r(a) : le(a);
    return n ? n(l) : l;
  }
  get [Symbol.toStringTag]() {
    return "RequestHandler";
  }
};
function Sd(e9) {
  if (e9) {
    if (e9.kind === "batch") return { kind: "batch", options: { isolationLevel: e9.isolationLevel } };
    if (e9.kind === "itx") return { kind: "itx", options: el(e9) };
    X(e9, "Unknown transaction kind");
  }
}
function el(e9) {
  return { id: e9.id, payload: e9.payload };
}
function vd(e9, t) {
  return (0, Xa.hasBatchIndex)(e9) && (t == null ? void 0 : t.kind) === "batch" && e9.batchRequestIdx !== t.index;
}
function Cd(e9) {
  return e9.code === "P2009" || e9.code === "P2012";
}
function tl(e9) {
  if (e9.kind === "Union") return { kind: "Union", errors: e9.errors.map(tl) };
  if (Array.isArray(e9.selectionPath)) {
    let [, ...t] = e9.selectionPath;
    return { ...e9, selectionPath: t };
  }
  return e9;
}
var ii = Or;
var sl = V(en());
var v = class extends Error {
  constructor(t) {
    super(t + `
Read more at https://pris.ly/d/client-constructor`), this.name = "PrismaClientConstructorValidationError";
  }
  get [Symbol.toStringTag]() {
    return "PrismaClientConstructorValidationError";
  }
};
at(v, "PrismaClientConstructorValidationError");
var rl = ["errorFormat", "adapter", "accelerateUrl", "log", "transactionOptions", "omit", "comments", "__internal"], nl = ["pretty", "colorless", "minimal"], il = ["info", "query", "warn", "error"], Rd = { adapter: () => {
}, accelerateUrl: (e9) => {
  if (e9 !== void 0) {
    if (typeof e9 != "string") throw new v(`Invalid value ${JSON.stringify(e9)} for "accelerateUrl" provided to PrismaClient constructor.`);
    if (e9.trim().length === 0) throw new v('"accelerateUrl" provided to PrismaClient constructor must be a non-empty string.');
  }
}, errorFormat: (e9) => {
  if (e9) {
    if (typeof e9 != "string") throw new v(`Invalid value ${JSON.stringify(e9)} for "errorFormat" provided to PrismaClient constructor.`);
    if (!nl.includes(e9)) {
      let t = Nt(e9, nl);
      throw new v(`Invalid errorFormat ${e9} provided to PrismaClient constructor.${t}`);
    }
  }
}, log: (e9) => {
  if (!e9) return;
  if (!Array.isArray(e9)) throw new v(`Invalid value ${JSON.stringify(e9)} for "log" provided to PrismaClient constructor.`);
  function t(r) {
    if (typeof r == "string" && !il.includes(r)) {
      let n = Nt(r, il);
      throw new v(`Invalid log level "${r}" provided to PrismaClient constructor.${n}`);
    }
  }
  for (let r of e9) {
    t(r);
    let n = { level: t, emit: (i) => {
      let o = ["stdout", "event"];
      if (!o.includes(i)) {
        let s = Nt(i, o);
        throw new v(`Invalid value ${JSON.stringify(i)} for "emit" in logLevel provided to PrismaClient constructor.${s}`);
      }
    } };
    if (r && typeof r == "object") for (let [i, o] of Object.entries(r)) if (n[i]) n[i](o);
    else throw new v(`Invalid property ${i} for "log" provided to PrismaClient constructor`);
  }
}, transactionOptions: (e9) => {
  if (!e9) return;
  let t = e9.maxWait;
  if (t != null && t <= 0) throw new v(`Invalid value ${t} for maxWait in "transactionOptions" provided to PrismaClient constructor. maxWait needs to be greater than 0`);
  let r = e9.timeout;
  if (r != null && r <= 0) throw new v(`Invalid value ${r} for timeout in "transactionOptions" provided to PrismaClient constructor. timeout needs to be greater than 0`);
}, omit: (e9, t) => {
  if (typeof e9 != "object") throw new v('"omit" option is expected to be an object.');
  if (e9 === null) throw new v('"omit" option can not be `null`');
  let r = [];
  for (let [n, i] of Object.entries(e9)) {
    let o = Id(n, t.runtimeDataModel);
    if (!o) {
      r.push({ kind: "UnknownModel", modelKey: n });
      continue;
    }
    for (let [s, a] of Object.entries(i)) {
      let l = o.fields.find((c) => c.name === s);
      if (!l) {
        r.push({ kind: "UnknownField", modelKey: n, fieldName: s });
        continue;
      }
      if (l.relationName) {
        r.push({ kind: "RelationInOmit", modelKey: n, fieldName: s });
        continue;
      }
      typeof a != "boolean" && r.push({ kind: "InvalidFieldValue", modelKey: n, fieldName: s });
    }
  }
  if (r.length > 0) throw new v(Fd(e9, r));
}, comments: (e9) => {
  if (e9 !== void 0) {
    if (!Array.isArray(e9)) throw new v(`Invalid value ${JSON.stringify(e9)} for "comments" provided to PrismaClient constructor. Expected an array of SQL commenter plugins.`);
    for (let t = 0; t < e9.length; t++) if (typeof e9[t] != "function") throw new v(`Invalid value at index ${t} for "comments" provided to PrismaClient constructor. Each plugin must be a function.`);
  }
}, __internal: (e9) => {
  if (!e9) return;
  let t = ["debug", "engine", "configOverride"];
  if (typeof e9 != "object") throw new v(`Invalid value ${JSON.stringify(e9)} for "__internal" to PrismaClient constructor`);
  for (let [r] of Object.entries(e9)) if (!t.includes(r)) {
    let n = Nt(r, t);
    throw new v(`Invalid property ${JSON.stringify(r)} for "__internal" provided to PrismaClient constructor.${n}`);
  }
} };
function kd(e9) {
  let t = e9.adapter !== void 0, r = e9.accelerateUrl !== void 0;
  if (t && r) throw new v('The "adapter" and "accelerateUrl" options are mutually exclusive. Please provide only one of them.');
  if (!t && !r) throw new v('Using engine type "client" requires either "adapter" or "accelerateUrl" to be provided to PrismaClient constructor.');
}
function al(e9, t) {
  for (let [r, n] of Object.entries(e9)) {
    if (!rl.includes(r)) {
      let i = Nt(r, rl);
      throw new v(`Unknown property ${r} provided to PrismaClient constructor.${i}`);
    }
    Rd[r](n, t);
  }
  kd(e9);
}
function Nt(e9, t) {
  if (t.length === 0 || typeof e9 != "string") return "";
  let r = Od(e9, t);
  return r ? ` Did you mean "${r}"?` : "";
}
function Od(e9, t) {
  if (t.length === 0) return null;
  let r = t.map((i) => ({ value: i, distance: (0, sl.default)(e9, i) }));
  r.sort((i, o) => i.distance < o.distance ? -1 : 1);
  let n = r[0];
  return n.distance < 3 ? n.value : null;
}
function Id(e9, t) {
  return ol(t.models, e9) ?? ol(t.types, e9);
}
function ol(e9, t) {
  let r = Object.keys(e9).find((n) => ie(n) === t);
  if (r) return e9[r];
}
function Fd(e9, t) {
  var _a4, _b2, _c4, _d3;
  let r = Ne(e9);
  for (let o of t) switch (o.kind) {
    case "UnknownModel":
      (_a4 = r.arguments.getField(o.modelKey)) == null ? void 0 : _a4.markAsError(), r.addErrorMessage(() => `Unknown model name: ${o.modelKey}.`);
      break;
    case "UnknownField":
      (_b2 = r.arguments.getDeepField([o.modelKey, o.fieldName])) == null ? void 0 : _b2.markAsError(), r.addErrorMessage(() => `Model "${o.modelKey}" does not have a field named "${o.fieldName}".`);
      break;
    case "RelationInOmit":
      (_c4 = r.arguments.getDeepField([o.modelKey, o.fieldName])) == null ? void 0 : _c4.markAsError(), r.addErrorMessage(() => 'Relations are already excluded by default and can not be specified in "omit".');
      break;
    case "InvalidFieldValue":
      (_d3 = r.arguments.getDeepFieldValue([o.modelKey, o.fieldName])) == null ? void 0 : _d3.markAsError(), r.addErrorMessage(() => "Omit field option value must be a boolean.");
      break;
  }
  let { message: n, args: i } = er(r, "colorless");
  return `Error validating "omit" option:

${i}

${n}`;
}
var ll = dist;
function cl(e9) {
  return e9.length === 0 ? Promise.resolve([]) : new Promise((t, r) => {
    let n = new Array(e9.length), i = null, o = false, s = 0, a = () => {
      o || (s++, s === e9.length && (o = true, i ? r(i) : t(n)));
    }, l = (c) => {
      o || (o = true, r(c));
    };
    for (let c = 0; c < e9.length; c++) e9[c].then((u) => {
      n[c] = u, a();
    }, (u) => {
      if (!(0, ll.hasBatchIndex)(u)) {
        l(u);
        return;
      }
      u.batchRequestIdx === c ? l(u) : (i || (i = u), a());
    });
  });
}
var _t = M("prisma:client");
typeof globalThis == "object" && (globalThis.NODE_CLIENT = true);
var Md = { requestArgsToMiddlewareArgs: (e9) => e9, middlewareArgsToRequestArgs: (e9) => e9 }, Dd = Symbol.for("prisma.client.transaction.id"), Nd = { id: 0, nextId() {
  return ++this.id;
} };
function fl(e9) {
  class t {
    constructor(n) {
      __publicField(this, "_originalClient", this);
      __publicField(this, "_runtimeDataModel");
      __publicField(this, "_requestHandler");
      __publicField(this, "_connectionPromise");
      __publicField(this, "_disconnectionPromise");
      __publicField(this, "_engineConfig");
      __publicField(this, "_accelerateEngineConfig");
      __publicField(this, "_clientVersion");
      __publicField(this, "_errorFormat");
      __publicField(this, "_tracingHelper");
      __publicField(this, "_previewFeatures");
      __publicField(this, "_activeProvider");
      __publicField(this, "_globalOmit");
      __publicField(this, "_extensions");
      __publicField(this, "_engine");
      __publicField(this, "_appliedParent");
      __publicField(this, "_createPrismaPromise", ei());
      __publicField(this, "$extends", Io);
      var _a4, _b2, _c4, _d3, _e9;
      if (!n) throw new w.PrismaClientInitializationError("`PrismaClient` needs to be constructed with a non-empty, valid `PrismaClientOptions`:\n\n```\nnew PrismaClient({\n  ...\n})\n```\n\nor\n\n```\nconstructor() {\n  super({ ... });\n}\n```\n          ", ii);
      e9 = ((_b2 = (_a4 = n.__internal) == null ? void 0 : _a4.configOverride) == null ? void 0 : _b2.call(_a4, e9)) ?? e9, al(n, e9);
      let i = new ml.EventEmitter().on("error", () => {
      });
      this._extensions = _e.empty(), this._previewFeatures = e9.previewFeatures, this._clientVersion = e9.clientVersion ?? ii, this._activeProvider = e9.activeProvider, this._globalOmit = n == null ? void 0 : n.omit, this._tracingHelper = Ga();
      let o;
      if (n.adapter) {
        o = n.adapter;
        let s = e9.activeProvider === "postgresql" || e9.activeProvider === "cockroachdb" ? "postgres" : e9.activeProvider;
        if (o.provider !== s) throw new w.PrismaClientInitializationError(`The Driver Adapter \`${o.adapterName}\`, based on \`${o.provider}\`, is not compatible with the provider \`${s}\` specified in the Prisma schema.`, this._clientVersion);
      }
      try {
        let s = n ?? {}, l = (s.__internal ?? {}).debug === true;
        if (l && M.enable("prisma:client"), s.errorFormat ? this._errorFormat = s.errorFormat : process.env.NODE_ENV === "production" ? this._errorFormat = "minimal" : process.env.NO_COLOR ? this._errorFormat = "colorless" : this._errorFormat = "colorless", this._runtimeDataModel = e9.runtimeDataModel, this._engineConfig = { enableDebugLogs: l, logLevel: s.log && za(s.log), logQueries: s.log && !!(typeof s.log == "string" ? s.log === "query" : s.log.find((c) => typeof c == "string" ? c === "query" : c.level === "query")), compilerWasm: e9.compilerWasm, clientVersion: e9.clientVersion, previewFeatures: this._previewFeatures, activeProvider: e9.activeProvider, inlineSchema: e9.inlineSchema, tracingHelper: this._tracingHelper, transactionOptions: { maxWait: ((_c4 = s.transactionOptions) == null ? void 0 : _c4.maxWait) ?? 2e3, timeout: ((_d3 = s.transactionOptions) == null ? void 0 : _d3.timeout) ?? 5e3, isolationLevel: (_e9 = s.transactionOptions) == null ? void 0 : _e9.isolationLevel }, logEmitter: i, adapter: o, accelerateUrl: s.accelerateUrl, sqlCommenters: s.comments }, this._accelerateEngineConfig = Object.create(this._engineConfig), this._accelerateEngineConfig.accelerateUtils = { resolveDatasourceUrl: () => {
          if (s.accelerateUrl) return s.accelerateUrl;
          throw new w.PrismaClientInitializationError(`\`accelerateUrl\` is required when using \`@prisma/extension-accelerate\`:

new PrismaClient({
  accelerateUrl: "prisma://...",
}).$extends(withAccelerate())
`, e9.clientVersion);
        } }, _t("clientVersion", e9.clientVersion), this._engine = Fa(this._engineConfig), this._requestHandler = new qr(this, i), s.log) for (let c of s.log) {
          let u = typeof c == "string" ? c : c.emit === "stdout" ? c.level : null;
          u && this.$on(u, (p) => {
            ot.log(`${ot.tags[u] ?? ""}`, p.message || p.query);
          });
        }
      } catch (s) {
        throw s.clientVersion = this._clientVersion, s;
      }
      return this._appliedParent = ht(this);
    }
    get [Symbol.toStringTag]() {
      return "PrismaClient";
    }
    $on(n, i) {
      return n === "beforeExit" ? this._engine.onBeforeExit(i) : n && this._engineConfig.logEmitter.on(n, i), this;
    }
    $connect() {
      try {
        return this._engine.start();
      } catch (n) {
        throw n.clientVersion = this._clientVersion, n;
      }
    }
    async $disconnect() {
      try {
        await this._engine.stop();
      } catch (n) {
        throw n.clientVersion = this._clientVersion, n;
      } finally {
        bi();
      }
    }
    $executeRawInternal(n, i, o, s) {
      let a = this._activeProvider;
      return this._request({ action: "executeRaw", args: o, transaction: n, clientMethod: i, argsMapper: Xn({ clientMethod: i, activeProvider: a }), callsite: ae(this._errorFormat), dataPath: [], middlewareArgsMapper: s });
    }
    $executeRaw(n, ...i) {
      return this._createPrismaPromise((o) => {
        if (n.raw !== void 0 || n.sql !== void 0) {
          let [s, a] = ul(n, i);
          return Yn(this._activeProvider, s.text, s.values, Array.isArray(n) ? "prisma.$executeRaw`<SQL>`" : "prisma.$executeRaw(sql`<SQL>`)"), this.$executeRawInternal(o, "$executeRaw", s, a);
        }
        throw new w.PrismaClientValidationError("`$executeRaw` is a tag function, please use it like the following:\n```\nconst result = await prisma.$executeRaw`UPDATE User SET cool = ${true} WHERE email = ${'user@email.com'};`\n```\n\nOr read our docs at https://www.prisma.io/docs/concepts/components/prisma-client/raw-database-access#executeraw\n", { clientVersion: this._clientVersion });
      });
    }
    $executeRawUnsafe(n, ...i) {
      return this._createPrismaPromise((o) => (Yn(this._activeProvider, n, i, "prisma.$executeRawUnsafe(<SQL>, [...values])"), this.$executeRawInternal(o, "$executeRawUnsafe", [n, ...i])));
    }
    $runCommandRaw(n) {
      if (e9.activeProvider !== "mongodb") throw new w.PrismaClientValidationError(`The ${e9.activeProvider} provider does not support $runCommandRaw. Use the mongodb provider.`, { clientVersion: this._clientVersion });
      return this._createPrismaPromise((i) => this._request({ args: n, clientMethod: "$runCommandRaw", dataPath: [], action: "runCommandRaw", argsMapper: Ma, callsite: ae(this._errorFormat), transaction: i }));
    }
    async $queryRawInternal(n, i, o, s) {
      let a = this._activeProvider;
      return this._request({ action: "queryRaw", args: o, transaction: n, clientMethod: i, argsMapper: Xn({ clientMethod: i, activeProvider: a }), callsite: ae(this._errorFormat), dataPath: [], middlewareArgsMapper: s });
    }
    $queryRaw(n, ...i) {
      return this._createPrismaPromise((o) => {
        if (n.raw !== void 0 || n.sql !== void 0) return this.$queryRawInternal(o, "$queryRaw", ...ul(n, i));
        throw new w.PrismaClientValidationError("`$queryRaw` is a tag function, please use it like the following:\n```\nconst result = await prisma.$queryRaw`SELECT * FROM User WHERE id = ${1} OR email = ${'user@email.com'};`\n```\n\nOr read our docs at https://www.prisma.io/docs/concepts/components/prisma-client/raw-database-access#queryraw\n", { clientVersion: this._clientVersion });
      });
    }
    $queryRawTyped(n) {
      return this._createPrismaPromise((i) => {
        if (!this._hasPreviewFlag("typedSql")) throw new w.PrismaClientValidationError("`typedSql` preview feature must be enabled in order to access $queryRawTyped API", { clientVersion: this._clientVersion });
        return this.$queryRawInternal(i, "$queryRawTyped", n);
      });
    }
    $queryRawUnsafe(n, ...i) {
      return this._createPrismaPromise((o) => this.$queryRawInternal(o, "$queryRawUnsafe", [n, ...i]));
    }
    _transactionWithArray({ promises: n, options: i }) {
      let o = Nd.nextId(), s = Ka(n.length), a = n.map((l, c) => {
        var _a4;
        if ((l == null ? void 0 : l[Symbol.toStringTag]) !== "PrismaPromise") throw new Error("All elements of the array need to be Prisma Client promises. Hint: Please make sure you are not awaiting the Prisma client calls you intended to pass in the $transaction function.");
        let u = (i == null ? void 0 : i.isolationLevel) ?? this._engineConfig.transactionOptions.isolationLevel, p = { kind: "batch", id: o, index: c, isolationLevel: u, lock: s };
        return ((_a4 = l.requestTransaction) == null ? void 0 : _a4.call(l, p)) ?? l;
      });
      return cl(a);
    }
    async _transactionWithCallback({ callback: n, options: i }) {
      let o = { traceparent: this._tracingHelper.getTraceParent() }, s = { maxWait: (i == null ? void 0 : i.maxWait) ?? this._engineConfig.transactionOptions.maxWait, timeout: (i == null ? void 0 : i.timeout) ?? this._engineConfig.transactionOptions.timeout, isolationLevel: (i == null ? void 0 : i.isolationLevel) ?? this._engineConfig.transactionOptions.isolationLevel }, a = await this._engine.transaction("start", o, s), l;
      try {
        let c = { kind: "itx", ...a };
        l = await n(this._createItxClient(c)), await this._engine.transaction("commit", o, a);
      } catch (c) {
        throw await this._engine.transaction("rollback", o, a).catch(() => {
        }), c;
      }
      return l;
    }
    _createItxClient(n) {
      return Q(ht(Q(Oo(this), [N("_appliedParent", () => this._appliedParent._createItxClient(n)), N("_createPrismaPromise", () => ei(n)), N(Dd, () => n.id)])), [Le(No)]);
    }
    $transaction(n, i) {
      var _a4;
      let o;
      typeof n == "function" ? ((_a4 = this._engineConfig.adapter) == null ? void 0 : _a4.adapterName) === "@prisma/adapter-d1" ? o = () => {
        throw new Error("Cloudflare D1 does not support interactive transactions. We recommend you to refactor your queries with that limitation in mind, and use batch transactions with `prisma.$transactions([])` where applicable.");
      } : o = () => this._transactionWithCallback({ callback: n, options: i }) : o = () => this._transactionWithArray({ promises: n, options: i });
      let s = { name: "transaction", attributes: { method: "$transaction" } };
      return this._tracingHelper.runInChildSpan(s, o);
    }
    _request(n) {
      n.otelParentCtx = this._tracingHelper.getActiveContext();
      let i = n.middlewareArgsMapper ?? Md, o = { args: i.requestArgsToMiddlewareArgs(n.args), dataPath: n.dataPath, runInTransaction: !!n.transaction, action: n.action, model: n.model }, s = { operation: { name: "operation", attributes: { method: o.action, model: o.model, name: o.model ? `${o.model}.${o.action}` : o.action } } }, a = async (l) => {
        let { runInTransaction: c, args: u, ...p } = l, y = { ...n, ...p };
        u && (y.args = i.middlewareArgsToRequestArgs(u)), n.transaction !== void 0 && c === false && delete y.transaction;
        let h = await qo(this, y);
        return y.model ? Do({ result: h, modelName: y.model, args: y.args, extensions: this._extensions, runtimeDataModel: this._runtimeDataModel, globalOmit: this._globalOmit }) : h;
      };
      return this._tracingHelper.runInChildSpan(s.operation, () => new dl.AsyncResource("prisma-client-request").runInAsyncScope(() => a(o)));
    }
    async _executeRequest({ args: n, clientMethod: i, dataPath: o, callsite: s, action: a, model: l, argsMapper: c, transaction: u, unpacker: p, otelParentCtx: y, customDataProxyFetch: h }) {
      try {
        n = c ? c(n) : n;
        let g = { name: "serialize" }, E = this._tracingHelper.runInChildSpan(g, () => or({ modelName: l, runtimeDataModel: this._runtimeDataModel, action: a, args: n, clientMethod: i, callsite: s, extensions: this._extensions, errorFormat: this._errorFormat, clientVersion: this._clientVersion, previewFeatures: this._previewFeatures, globalOmit: this._globalOmit }));
        return M.enabled("prisma:client") && (_t("Prisma Client call:"), _t(`prisma.${i}(${xo(n)})`), _t("Generated request:"), _t(JSON.stringify(E, null, 2) + `
`)), (u == null ? void 0 : u.kind) === "batch" && await u.lock, this._requestHandler.request({ protocolQuery: E, modelName: l, action: a, clientMethod: i, dataPath: o, callsite: s, args: n, extensions: this._extensions, transaction: u, unpacker: p, otelParentCtx: y, otelChildCtx: this._tracingHelper.getActiveContext(), globalOmit: this._globalOmit, customDataProxyFetch: h });
      } catch (g) {
        throw g.clientVersion = this._clientVersion, g;
      }
    }
    _hasPreviewFlag(n) {
      var _a4;
      return !!((_a4 = this._engineConfig.previewFeatures) == null ? void 0 : _a4.includes(n));
    }
  }
  return t;
}
function ul(e9, t) {
  return _d(e9) ? [new pl.Sql(e9, t), ja] : [e9, Ba];
}
function _d(e9) {
  return Array.isArray(e9) && Array.isArray(e9.raw);
}
var Ld = /* @__PURE__ */ new Set(["toJSON", "$$typeof", "asymmetricMatch", Symbol.iterator, Symbol.toStringTag, Symbol.isConcatSpreadable, Symbol.toPrimitive]);
function gl(e9) {
  return new Proxy(e9, { get(t, r) {
    if (r in t) return t[r];
    if (!Ld.has(r)) throw new TypeError(`Invalid enum value: ${String(r)}`);
  } });
}
var $d = () => {
  var _a4, _b2;
  return ((_b2 = (_a4 = globalThis.process) == null ? void 0 : _a4.release) == null ? void 0 : _b2.name) === "node";
}, qd = () => {
  var _a4, _b2;
  return !!globalThis.Bun || !!((_b2 = (_a4 = globalThis.process) == null ? void 0 : _a4.versions) == null ? void 0 : _b2.bun);
}, Vd = () => !!globalThis.Deno, Ud = () => typeof globalThis.Netlify == "object", jd = () => typeof globalThis.EdgeRuntime == "object", Bd = () => {
  var _a4;
  return ((_a4 = globalThis.navigator) == null ? void 0 : _a4.userAgent) === "Cloudflare-Workers";
};
function Qd() {
  return [[Ud, "netlify"], [jd, "edge-light"], [Bd, "workerd"], [Vd, "deno"], [qd, "bun"], [$d, "node"]].flatMap((r) => r[0]() ? [r[1]] : []).at(0) ?? "";
}
var Hd = { node: "Node.js", workerd: "Cloudflare Workers", deno: "Deno and Deno Deploy", netlify: "Netlify Edge Functions", "edge-light": "Edge Runtime (Vercel Edge Functions, Vercel Edge Middleware, Next.js (Pages Router) Edge API Routes, Next.js (App Router) Edge Route Handlers or Next.js Middleware)" };
function yl() {
  let e9 = Qd();
  return { id: e9, prettyName: Hd[e9] || e9, isEdge: ["workerd", "deno", "netlify", "edge-light"].includes(e9) };
}
var w = dist, Z = dist, D = dist, hl = dist;
const config = {
  "previewFeatures": [],
  "clientVersion": "7.2.0",
  "engineVersion": "0c8ef2ce45c83248ab3df073180d5eda9e8be7a3",
  "activeProvider": "postgresql",
  "inlineSchema": '// This is your Prisma schema file,\n// learn more about it in the docs: https://pris.ly/d/prisma-schema\n\n// Looking for ways to speed up your queries, or scale easily with your serverless or edge functions?\n// Try Prisma Accelerate: https://pris.ly/cli/accelerate-init\n\ngenerator client {\n  provider = "prisma-client"\n  output   = "../generated/prisma"\n}\n\ndatasource db {\n  provider = "postgresql"\n}\n\n// ============ School ============\n\nmodel School {\n  id                             Int      @id @default(autoincrement())\n  totalNormalClassesNumber       Int\n  totalSportClassesNumber        Int\n  totalScienceClassesNumber      Int\n  totalPhysicClassesNumber       Int\n  totalInformatiqueClassesNumber Int\n  totalTechniqueClassesNumber    Int\n  createdAt                      DateTime @default(now())\n}\n\n// ============ Teacher ============\n\nmodel Teacher {\n  id              Int      @id @default(autoincrement())\n  name            String\n  email           String?\n  phone           String?\n  status          String?\n  maxHoursPerWeek Int      @default(20)\n  createdAt       DateTime @default(now())\n  updatedAt       DateTime @default(now()) @updatedAt\n\n  subjects     TeacherSubject[]\n  availability TeacherAvailability[]\n  timetables   Timetable[]\n  classes      TeacherClass[]\n\n  @@index([name, phone, email])\n}\n\n// ============ TeacherSubject ============\n\nmodel TeacherSubject {\n  id        Int      @id @default(autoincrement())\n  teacherId Int\n  subjectId Int\n  createdAt DateTime @default(now())\n\n  teacher Teacher @relation(fields: [teacherId], references: [id], onDelete: Cascade)\n  subject Subject @relation(fields: [subjectId], references: [id], onDelete: Cascade)\n\n  @@unique([teacherId, subjectId])\n}\n\n// ============ TeacherAvailability ============\n\nmodel TeacherAvailability {\n  id        Int      @id @default(autoincrement())\n  teacherId Int\n  dayOfWeek Int // 0=Monday, 5=Saturday\n  startTime String // HH:MM\n  endTime   String // HH:MM\n  createdAt DateTime @default(now())\n\n  teacher Teacher @relation(fields: [teacherId], references: [id], onDelete: Cascade)\n\n  @@unique([teacherId, dayOfWeek, startTime, endTime])\n  @@index([teacherId, dayOfWeek])\n}\n\n// ============ SUBJECTS ============\n\nmodel Subject {\n  id        Int      @id @default(autoincrement())\n  name      String   @unique\n  code      String?  @unique\n  createdAt DateTime @default(now())\n  updatedAt DateTime @updatedAt\n\n  teachers       TeacherSubject[]\n  timetables     Timetable[]\n  teacherClasses TeacherClass[]\n  levelSubjects  LevelSubject[]\n}\n\n// ============ LEVELS & CURRICULUM ============\n\nmodel Level {\n  id            Int      @id @default(autoincrement())\n  levelNumber   Int\n  branch        String?\n  minStudents   Int? // Minimum students in a class at this level\n  maxStudents   Int? // Maximum students in a class at this level\n  totalStudents Int? // Total students in all classes of this level\n  createdAt     DateTime @default(now())\n  updatedAt     DateTime @updatedAt\n\n  classes       Class[]\n  levelSubjects LevelSubject[]\n\n  @@unique([levelNumber, branch])\n  @@index([levelNumber])\n}\n\n// ============ LevelSubject  ============\n\nmodel LevelSubject {\n  id           Int      @id @default(autoincrement())\n  levelId      Int\n  subjectId    Int\n  hoursPerWeek Int      @default(2)\n  createdAt    DateTime @default(now())\n  updatedAt    DateTime @updatedAt\n\n  level   Level   @relation(fields: [levelId], references: [id], onDelete: Cascade)\n  subject Subject @relation(fields: [subjectId], references: [id], onDelete: Cascade)\n\n  @@unique([levelId, subjectId])\n  @@index([levelId])\n}\n\n// ============ CLASSES ============\n\nmodel Class {\n  id           Int      @id @default(autoincrement())\n  name         String\n  levelId      Int\n  studentCount Int\n  createdAt    DateTime @default(now())\n  updatedAt    DateTime @updatedAt\n\n  level      Level          @relation(fields: [levelId], references: [id], onDelete: Cascade)\n  timetables Timetable[]\n  teachers   TeacherClass[]\n\n  @@unique([name, levelId])\n  @@index([levelId])\n}\n\n// ============ CLASSROOMS ============\nenum LabType {\n  PHYSIC\n  SCIENCE\n  INFORMATIQUE\n  SPORT\n  TECHNIQUE\n}\n\nmodel Classroom {\n  id           Int       @id @default(autoincrement())\n  name         String    @unique\n  building     String?\n  floor        Int?\n  capacity     Int // Maximum students\n  hasProjector Boolean   @default(true)\n  labs         LabType[]\n  createdAt    DateTime  @default(now())\n  updatedAt    DateTime  @updatedAt\n\n  timetables   Timetable[]\n  availability ClassroomAvailability[]\n\n  @@index([capacity])\n}\n\n// ============ ClassroomAvailability ============\n\nmodel ClassroomAvailability {\n  id          Int      @id @default(autoincrement())\n  classroomId Int\n  dayOfWeek   Int // 0=Monday, 5=Saturday\n  startTime   String // HH:MM\n  endTime     String // HH:MM\n  isAvailable Boolean  @default(true)\n  reason      String? // Maintenance, Cleaning, etc.\n  createdAt   DateTime @default(now())\n\n  classroom Classroom @relation(fields: [classroomId], references: [id], onDelete: Cascade)\n\n  @@unique([classroomId, dayOfWeek, startTime, endTime])\n  @@index([classroomId, dayOfWeek])\n}\n\n// ============ TIME SLOTS ============\n\nmodel TimeSlot {\n  id              Int      @id @default(autoincrement())\n  startTime       String // HH:MM\n  endTime         String // HH:MM\n  dayOfWeek       Int // 0=Monday, 5=Saturday\n  durationMinutes Int\n  slotNumber      Int // 1st slot, 2nd slot, etc. for ordering\n  createdAt       DateTime @default(now())\n\n  timetables Timetable[]\n\n  @@unique([dayOfWeek, startTime, endTime])\n  @@index([dayOfWeek, slotNumber])\n}\n\n// ============ TEACHER CLASS ASSIGNMENT ============\n\nmodel TeacherClass {\n  id              Int      @id @default(autoincrement())\n  teacherId       Int\n  classId         Int\n  subjectId       Int\n  maxHoursPerWeek Int?\n  createdAt       DateTime @default(now())\n  updatedAt       DateTime @updatedAt\n\n  teacher Teacher @relation(fields: [teacherId], references: [id], onDelete: Cascade)\n  class   Class   @relation(fields: [classId], references: [id], onDelete: Cascade)\n  subject Subject @relation(fields: [subjectId], references: [id], onDelete: Cascade)\n\n  @@unique([teacherId, classId, subjectId])\n  @@index([classId])\n  @@index([subjectId])\n}\n\n// ============ TIMETABLE ============\n\nmodel Timetable {\n  id          Int      @id @default(autoincrement())\n  classId     Int\n  subjectId   Int\n  teacherId   Int\n  classroomId Int\n  dayOfWeek   Int // 0=Monday, 5=Saturday\n  timeSlotId  Int\n  roomNumber  String? // Alternative: specific room number\n  generatedAt DateTime @default(now())\n  updatedAt   DateTime @updatedAt\n\n  class     Class     @relation(fields: [classId], references: [id], onDelete: Cascade)\n  subject   Subject   @relation(fields: [subjectId], references: [id], onDelete: Cascade)\n  teacher   Teacher   @relation(fields: [teacherId], references: [id], onDelete: Cascade)\n  classroom Classroom @relation(fields: [classroomId], references: [id], onDelete: Cascade)\n  timeSlot  TimeSlot  @relation(fields: [timeSlotId], references: [id], onDelete: Cascade)\n\n  // Ensure no overlaps\n  @@unique([classId, dayOfWeek, timeSlotId]) // No class double booking\n  @@unique([teacherId, dayOfWeek, timeSlotId]) // No teacher double booking\n  @@unique([classroomId, dayOfWeek, timeSlotId]) // No room double booking\n  @@index([classId])\n  @@index([teacherId])\n  @@index([classroomId])\n  @@index([dayOfWeek])\n}\n',
  "runtimeDataModel": {
    "models": {},
    "enums": {},
    "types": {}
  }
};
config.runtimeDataModel = JSON.parse('{"models":{"School":{"fields":[{"name":"id","kind":"scalar","type":"Int"},{"name":"totalNormalClassesNumber","kind":"scalar","type":"Int"},{"name":"totalSportClassesNumber","kind":"scalar","type":"Int"},{"name":"totalScienceClassesNumber","kind":"scalar","type":"Int"},{"name":"totalPhysicClassesNumber","kind":"scalar","type":"Int"},{"name":"totalInformatiqueClassesNumber","kind":"scalar","type":"Int"},{"name":"totalTechniqueClassesNumber","kind":"scalar","type":"Int"},{"name":"createdAt","kind":"scalar","type":"DateTime"}],"dbName":null},"Teacher":{"fields":[{"name":"id","kind":"scalar","type":"Int"},{"name":"name","kind":"scalar","type":"String"},{"name":"email","kind":"scalar","type":"String"},{"name":"phone","kind":"scalar","type":"String"},{"name":"status","kind":"scalar","type":"String"},{"name":"maxHoursPerWeek","kind":"scalar","type":"Int"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"},{"name":"subjects","kind":"object","type":"TeacherSubject","relationName":"TeacherToTeacherSubject"},{"name":"availability","kind":"object","type":"TeacherAvailability","relationName":"TeacherToTeacherAvailability"},{"name":"timetables","kind":"object","type":"Timetable","relationName":"TeacherToTimetable"},{"name":"classes","kind":"object","type":"TeacherClass","relationName":"TeacherToTeacherClass"}],"dbName":null},"TeacherSubject":{"fields":[{"name":"id","kind":"scalar","type":"Int"},{"name":"teacherId","kind":"scalar","type":"Int"},{"name":"subjectId","kind":"scalar","type":"Int"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"teacher","kind":"object","type":"Teacher","relationName":"TeacherToTeacherSubject"},{"name":"subject","kind":"object","type":"Subject","relationName":"SubjectToTeacherSubject"}],"dbName":null},"TeacherAvailability":{"fields":[{"name":"id","kind":"scalar","type":"Int"},{"name":"teacherId","kind":"scalar","type":"Int"},{"name":"dayOfWeek","kind":"scalar","type":"Int"},{"name":"startTime","kind":"scalar","type":"String"},{"name":"endTime","kind":"scalar","type":"String"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"teacher","kind":"object","type":"Teacher","relationName":"TeacherToTeacherAvailability"}],"dbName":null},"Subject":{"fields":[{"name":"id","kind":"scalar","type":"Int"},{"name":"name","kind":"scalar","type":"String"},{"name":"code","kind":"scalar","type":"String"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"},{"name":"teachers","kind":"object","type":"TeacherSubject","relationName":"SubjectToTeacherSubject"},{"name":"timetables","kind":"object","type":"Timetable","relationName":"SubjectToTimetable"},{"name":"teacherClasses","kind":"object","type":"TeacherClass","relationName":"SubjectToTeacherClass"},{"name":"levelSubjects","kind":"object","type":"LevelSubject","relationName":"LevelSubjectToSubject"}],"dbName":null},"Level":{"fields":[{"name":"id","kind":"scalar","type":"Int"},{"name":"levelNumber","kind":"scalar","type":"Int"},{"name":"branch","kind":"scalar","type":"String"},{"name":"minStudents","kind":"scalar","type":"Int"},{"name":"maxStudents","kind":"scalar","type":"Int"},{"name":"totalStudents","kind":"scalar","type":"Int"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"},{"name":"classes","kind":"object","type":"Class","relationName":"ClassToLevel"},{"name":"levelSubjects","kind":"object","type":"LevelSubject","relationName":"LevelToLevelSubject"}],"dbName":null},"LevelSubject":{"fields":[{"name":"id","kind":"scalar","type":"Int"},{"name":"levelId","kind":"scalar","type":"Int"},{"name":"subjectId","kind":"scalar","type":"Int"},{"name":"hoursPerWeek","kind":"scalar","type":"Int"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"},{"name":"level","kind":"object","type":"Level","relationName":"LevelToLevelSubject"},{"name":"subject","kind":"object","type":"Subject","relationName":"LevelSubjectToSubject"}],"dbName":null},"Class":{"fields":[{"name":"id","kind":"scalar","type":"Int"},{"name":"name","kind":"scalar","type":"String"},{"name":"levelId","kind":"scalar","type":"Int"},{"name":"studentCount","kind":"scalar","type":"Int"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"},{"name":"level","kind":"object","type":"Level","relationName":"ClassToLevel"},{"name":"timetables","kind":"object","type":"Timetable","relationName":"ClassToTimetable"},{"name":"teachers","kind":"object","type":"TeacherClass","relationName":"ClassToTeacherClass"}],"dbName":null},"Classroom":{"fields":[{"name":"id","kind":"scalar","type":"Int"},{"name":"name","kind":"scalar","type":"String"},{"name":"building","kind":"scalar","type":"String"},{"name":"floor","kind":"scalar","type":"Int"},{"name":"capacity","kind":"scalar","type":"Int"},{"name":"hasProjector","kind":"scalar","type":"Boolean"},{"name":"labs","kind":"enum","type":"LabType"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"},{"name":"timetables","kind":"object","type":"Timetable","relationName":"ClassroomToTimetable"},{"name":"availability","kind":"object","type":"ClassroomAvailability","relationName":"ClassroomToClassroomAvailability"}],"dbName":null},"ClassroomAvailability":{"fields":[{"name":"id","kind":"scalar","type":"Int"},{"name":"classroomId","kind":"scalar","type":"Int"},{"name":"dayOfWeek","kind":"scalar","type":"Int"},{"name":"startTime","kind":"scalar","type":"String"},{"name":"endTime","kind":"scalar","type":"String"},{"name":"isAvailable","kind":"scalar","type":"Boolean"},{"name":"reason","kind":"scalar","type":"String"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"classroom","kind":"object","type":"Classroom","relationName":"ClassroomToClassroomAvailability"}],"dbName":null},"TimeSlot":{"fields":[{"name":"id","kind":"scalar","type":"Int"},{"name":"startTime","kind":"scalar","type":"String"},{"name":"endTime","kind":"scalar","type":"String"},{"name":"dayOfWeek","kind":"scalar","type":"Int"},{"name":"durationMinutes","kind":"scalar","type":"Int"},{"name":"slotNumber","kind":"scalar","type":"Int"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"timetables","kind":"object","type":"Timetable","relationName":"TimeSlotToTimetable"}],"dbName":null},"TeacherClass":{"fields":[{"name":"id","kind":"scalar","type":"Int"},{"name":"teacherId","kind":"scalar","type":"Int"},{"name":"classId","kind":"scalar","type":"Int"},{"name":"subjectId","kind":"scalar","type":"Int"},{"name":"maxHoursPerWeek","kind":"scalar","type":"Int"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"},{"name":"teacher","kind":"object","type":"Teacher","relationName":"TeacherToTeacherClass"},{"name":"class","kind":"object","type":"Class","relationName":"ClassToTeacherClass"},{"name":"subject","kind":"object","type":"Subject","relationName":"SubjectToTeacherClass"}],"dbName":null},"Timetable":{"fields":[{"name":"id","kind":"scalar","type":"Int"},{"name":"classId","kind":"scalar","type":"Int"},{"name":"subjectId","kind":"scalar","type":"Int"},{"name":"teacherId","kind":"scalar","type":"Int"},{"name":"classroomId","kind":"scalar","type":"Int"},{"name":"dayOfWeek","kind":"scalar","type":"Int"},{"name":"timeSlotId","kind":"scalar","type":"Int"},{"name":"roomNumber","kind":"scalar","type":"String"},{"name":"generatedAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"},{"name":"class","kind":"object","type":"Class","relationName":"ClassToTimetable"},{"name":"subject","kind":"object","type":"Subject","relationName":"SubjectToTimetable"},{"name":"teacher","kind":"object","type":"Teacher","relationName":"TeacherToTimetable"},{"name":"classroom","kind":"object","type":"Classroom","relationName":"ClassroomToTimetable"},{"name":"timeSlot","kind":"object","type":"TimeSlot","relationName":"TimeSlotToTimetable"}],"dbName":null}},"enums":{},"types":{}}');
async function decodeBase64AsWasm(wasmBase64) {
  const { Buffer: Buffer2 } = await import("node:buffer");
  const wasmArray = Buffer2.from(wasmBase64, "base64");
  return new WebAssembly.Module(wasmArray);
}
config.compilerWasm = {
  getRuntime: async () => await import("./query_compiler_bg.postgresql-gBoRaSMa.js"),
  getQueryCompilerWasmModule: async () => {
    const { wasm } = await import("./query_compiler_bg.postgresql.wasm-base64-Dzl6ZgFY.js");
    return await decodeBase64AsWasm(wasm);
  }
};
function getPrismaClientClass() {
  return client.getPrismaClient(config);
}
client.Extensions.getExtensionContext;
({
  DbNull: client.NullTypes.DbNull,
  JsonNull: client.NullTypes.JsonNull,
  AnyNull: client.NullTypes.AnyNull
});
client.makeStrictEnum({
  ReadUncommitted: "ReadUncommitted",
  ReadCommitted: "ReadCommitted",
  RepeatableRead: "RepeatableRead",
  Serializable: "Serializable"
});
client.Extensions.defineExtension;
globalThis["__dirname"] = path$1.dirname(fileURLToPath(import.meta.url));
const PrismaClient = getPrismaClientClass();
const connectionString = `${process.env.DATABASE_URL}`;
const adapter = new PrismaPgAdapterFactory({ connectionString });
const prisma = new PrismaClient({ adapter });
const setUpTeacher = () => {
  const serializeTeacher = (teacher) => {
    var _a4, _b2;
    return {
      ...teacher,
      createdAt: (_a4 = teacher.createdAt) == null ? void 0 : _a4.toISOString(),
      updatedAt: (_b2 = teacher.updatedAt) == null ? void 0 : _b2.toISOString()
    };
  };
  ipcMain.handle(
    "teacher:getAll",
    async (event, { page = 1, pageSize = 10, search = "" } = {}) => {
      try {
        const skip = (page - 1) * pageSize;
        const where = search ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { phone: { contains: search, mode: "insensitive" } },
            {
              subjects: {
                some: {
                  subject: {
                    name: { contains: search, mode: "insensitive" }
                  }
                }
              }
            }
          ]
        } : {};
        const [teachers, totalCount] = await Promise.all([
          prisma.teacher.findMany({
            where,
            skip,
            take: pageSize,
            include: {
              subjects: {
                include: {
                  subject: true
                }
              },
              availability: true
            },
            orderBy: { name: "asc" }
          }),
          prisma.teacher.count({ where })
        ]);
        return {
          success: true,
          data: teachers.map(serializeTeacher),
          pagination: {
            totalItems: totalCount,
            totalPages: Math.ceil(totalCount / pageSize),
            currentPage: page,
            pageSize
          }
        };
      } catch (error) {
        console.error("Prisma Fetch Error:", error);
        return {
          success: false,
          error: error instanceof Error ? error.message : "Unknown database error"
        };
      }
    }
  );
  ipcMain.handle(
    "teacher:create",
    async (event, data) => {
      try {
        const newTeacher = await prisma.teacher.create({
          data: {
            name: data.name,
            email: data.email,
            phone: data.phone,
            status: data.status || "Active"
            // Default to Active if not provided
          }
        });
        return { success: true, data: newTeacher };
      } catch (error) {
        return { success: false, error: error.message };
      }
    }
  );
  ipcMain.handle(
    "teacher:update",
    async (event, data) => {
      try {
        const updatedTeacher = await prisma.teacher.update({
          where: { id: data.id },
          data: {
            name: data.name,
            email: data.email,
            phone: data.phone,
            status: data.status
          }
        });
        return { success: true, data: updatedTeacher };
      } catch (error) {
        return { success: false, error: error.message };
      }
    }
  );
  ipcMain.handle("teacher:delete", async (event, id2) => {
    try {
      await prisma.teacher.delete({
        where: { id: id2 }
      });
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
};
const setupIpcTeacherSubjectsHandlers = () => {
  ipcMain.handle("teacherSubject:assign", async (event, data) => {
    try {
      const teacherSubject = await prisma.teacherSubject.upsert({
        where: {
          teacherId_subjectId: {
            teacherId: data.teacherId,
            subjectId: data.subjectId
          }
        },
        create: {
          teacherId: data.teacherId,
          subjectId: data.subjectId
        },
        update: {},
        include: {
          subject: true,
          teacher: true
        }
      });
      return { success: true, data: teacherSubject };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
  ipcMain.handle(
    "teacherSubject:unassign",
    async (event, teacherId, subjectId) => {
      try {
        await prisma.teacherSubject.delete({
          where: {
            teacherId_subjectId: {
              teacherId,
              subjectId
            }
          }
        });
        return { success: true };
      } catch (error) {
        return { success: false, error: error.message };
      }
    }
  );
  ipcMain.handle(
    "teacherSubject:getByTeacher",
    async (event, teacherId) => {
      try {
        if (!teacherId || typeof teacherId !== "number") {
          return {
            success: false,
            error: "Invalid teacher ID provided"
          };
        }
        const teacher = await prisma.teacher.findUnique({
          where: { id: teacherId }
        });
        if (!teacher) {
          return {
            success: false,
            error: `Teacher with ID ${teacherId} not found`
          };
        }
        const teacherSubjects = await prisma.teacherSubject.findMany({
          where: {
            teacherId
          },
          include: {
            subject: {
              select: {
                id: true,
                name: true,
                code: true
              }
            }
          },
          orderBy: {
            subject: {
              name: "asc"
              // Sort alphabetically by subject name
            }
          }
        });
        const formattedSubjects = teacherSubjects.map((ts2) => ({
          id: ts2.id,
          teacherId: ts2.teacherId,
          subjectId: ts2.subjectId,
          subject: {
            id: ts2.subject.id,
            name: ts2.subject.name,
            code: ts2.subject.code
          }
        }));
        return {
          success: true,
          data: formattedSubjects,
          count: formattedSubjects.length
        };
      } catch (error) {
        console.error("Error getting teacher subjects:", error);
        return {
          success: false,
          error: error.message
        };
      }
    }
  );
};
const setupIpcLevelSubjectsHandlers = () => {
  ipcMain.handle("levelSubject:assign", async (event, data) => {
    try {
      const { levelId, subjectId, hoursPerWeek = 2 } = data;
      if (!levelId || !subjectId) {
        return {
          success: false,
          error: "Level ID and Subject ID are required"
        };
      }
      const level = await prisma.level.findUnique({
        where: { id: levelId }
      });
      if (!level) {
        return {
          success: false,
          error: `Level with ID ${levelId} not found`
        };
      }
      const subject = await prisma.subject.findUnique({
        where: { id: subjectId }
      });
      if (!subject) {
        return {
          success: false,
          error: `Subject with ID ${subjectId} not found`
        };
      }
      const levelSubject = await prisma.levelSubject.upsert({
        where: {
          levelId_subjectId: {
            levelId,
            subjectId
          }
        },
        update: {
          hoursPerWeek
        },
        create: {
          levelId,
          subjectId,
          hoursPerWeek
        },
        include: {
          subject: true,
          level: true
        }
      });
      return { success: true, data: levelSubject };
    } catch (error) {
      console.error("Error assigning subject to level:", error);
      return { success: false, error: error.message };
    }
  });
  ipcMain.handle("levelSubject:unassign", async (event, data) => {
    try {
      const { levelId, subjectId } = data;
      if (!levelId || !subjectId) {
        return {
          success: false,
          error: "Level ID and Subject ID are required"
        };
      }
      await prisma.levelSubject.delete({
        where: {
          levelId_subjectId: {
            levelId,
            subjectId
          }
        }
      });
      return { success: true };
    } catch (error) {
      console.error("Error unassigning subject from level:", error);
      return { success: false, error: error.message };
    }
  });
  ipcMain.handle("levelSubject:getByLevel", async (event, levelId) => {
    try {
      if (!levelId || typeof levelId !== "number") {
        return {
          success: false,
          error: "Invalid level ID provided"
        };
      }
      const level = await prisma.level.findUnique({
        where: { id: levelId }
      });
      if (!level) {
        return {
          success: false,
          error: `Level with ID ${levelId} not found`
        };
      }
      const levelSubjects = await prisma.levelSubject.findMany({
        where: { levelId },
        include: {
          subject: {
            select: {
              id: true,
              name: true,
              code: true,
              hoursPerWeek: true
            }
          }
        },
        orderBy: {
          subject: { name: "asc" }
        }
      });
      const classesCount = await prisma.class.count({
        where: { levelId }
      });
      const formattedSubjects = levelSubjects.map((ls) => ({
        id: ls.id,
        levelId: ls.levelId,
        subjectId: ls.subjectId,
        hoursPerWeek: ls.hoursPerWeek,
        subject: {
          id: ls.subject.id,
          name: ls.subject.name,
          code: ls.subject.code,
          hoursPerWeek: ls.subject.hoursPerWeek
        }
      }));
      return {
        success: true,
        data: formattedSubjects,
        count: formattedSubjects.length,
        levelInfo: {
          id: level.id,
          levelNumber: level.levelNumber,
          branch: level.branch,
          classesCount
          // How many classes will inherit these subjects
        }
      };
    } catch (error) {
      console.error("Error getting level subjects:", error);
      return {
        success: false,
        error: error.message
      };
    }
  });
  ipcMain.handle("classSubject:getByClass", async (event, classId) => {
    try {
      if (!classId || typeof classId !== "number") {
        return {
          success: false,
          error: "Invalid class ID provided"
        };
      }
      const class_ = await prisma.class.findUnique({
        where: { id: classId },
        include: { level: true }
      });
      if (!class_) {
        return {
          success: false,
          error: `Class with ID ${classId} not found`
        };
      }
      const levelSubjects = await prisma.levelSubject.findMany({
        where: { levelId: class_.levelId },
        include: {
          subject: {
            select: {
              id: true,
              name: true,
              code: true,
              hoursPerWeek: true
            }
          }
        },
        orderBy: {
          subject: { name: "asc" }
        }
      });
      const allClassesInLevel = await prisma.class.findMany({
        where: { levelId: class_.levelId },
        select: { id: true, name: true },
        orderBy: { name: "asc" }
      });
      const formattedSubjects = levelSubjects.map((ls) => ({
        id: ls.id,
        levelId: ls.levelId,
        subjectId: ls.subjectId,
        hoursPerWeek: ls.hoursPerWeek,
        subject: {
          id: ls.subject.id,
          name: ls.subject.name,
          code: ls.subject.code,
          hoursPerWeek: ls.subject.hoursPerWeek
        }
      }));
      return {
        success: true,
        data: formattedSubjects,
        count: formattedSubjects.length,
        classInfo: {
          id: class_.id,
          name: class_.name,
          levelId: class_.levelId,
          levelNumber: class_.level.levelNumber,
          branch: class_.level.branch
        },
        sharedClassesInfo: {
          totalClassesWithSameLevel: allClassesInLevel.length,
          classes: allClassesInLevel,
          message: `These subjects are shared by all ${allClassesInLevel.length} class(es) in Level ${class_.level.levelNumber}${class_.level.branch ? ` - ${class_.level.branch}` : ""}`
        }
      };
    } catch (error) {
      console.error("Error getting class subjects:", error);
      return {
        success: false,
        error: error.message
      };
    }
  });
  ipcMain.handle("levelSubject:getByLevelNumber", async (event, data) => {
    try {
      const { levelNumber, branch } = data;
      if (!levelNumber) {
        return {
          success: false,
          error: "Level number is required"
        };
      }
      const level = await prisma.level.findUnique({
        where: {
          levelNumber_branch: {
            levelNumber,
            branch: branch || null
          }
        }
      });
      if (!level) {
        return {
          success: false,
          error: `Level ${levelNumber}${branch ? ` - ${branch}` : ""} not found`
        };
      }
      const levelSubjects = await prisma.levelSubject.findMany({
        where: { levelId: level.id },
        include: {
          subject: {
            select: {
              id: true,
              name: true,
              code: true,
              hoursPerWeek: true
            }
          }
        },
        orderBy: {
          subject: { name: "asc" }
        }
      });
      return {
        success: true,
        data: levelSubjects,
        count: levelSubjects.length,
        levelInfo: {
          id: level.id,
          levelNumber: level.levelNumber,
          branch: level.branch
        }
      };
    } catch (error) {
      console.error("Error getting level subjects by number:", error);
      return {
        success: false,
        error: error.message
      };
    }
  });
};
const setupIpcTeacherAvailabilityHandlers = () => {
  ipcMain.handle("availability:add", async (event, data) => {
    try {
      const availability = await prisma.teacherAvailability.create({
        data: {
          teacherId: data.teacherId,
          dayOfWeek: data.dayOfWeek,
          startTime: data.startTime,
          endTime: data.endTime
        }
      });
      return { success: true, data: availability };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
  ipcMain.handle("availability:getByTeacher", async (event, teacherId) => {
    try {
      const availability = await prisma.teacherAvailability.findMany({
        where: { teacherId }
      });
      return { success: true, data: availability };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
  ipcMain.handle("availability:delete", async (event, id2) => {
    try {
      await prisma.teacherAvailability.delete({ where: { id: id2 } });
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
};
const setupTeacherClassHandlers = () => {
  ipcMain.handle("teacherClass:assign", async (event, data) => {
    try {
      const { teacherId, classId, subjectId, maxHoursPerWeek } = data;
      const teacherSubject = await prisma.teacherSubject.findUnique({
        where: {
          teacherId_subjectId: {
            teacherId,
            subjectId
          }
        }
      });
      if (!teacherSubject) {
        return {
          success: false,
          error: "Teacher does not teach this subject"
        };
      }
      const teacherClass = await prisma.teacherClass.upsert({
        where: {
          teacherId_classId_subjectId: {
            teacherId,
            classId,
            subjectId
          }
        },
        update: {
          maxHoursPerWeek: maxHoursPerWeek || null
        },
        create: {
          teacherId,
          classId,
          subjectId,
          maxHoursPerWeek: maxHoursPerWeek || null
        },
        include: {
          teacher: true,
          class: {
            include: {
              level: true
            }
          },
          subject: true
        }
      });
      return { success: true, data: teacherClass };
    } catch (error) {
      console.error("Error assigning class to teacher:", error);
      return { success: false, error: error.message };
    }
  });
  ipcMain.handle("teacherClass:unassign", async (event, data) => {
    try {
      const { teacherId, classId, subjectId } = data;
      const result = await prisma.teacherClass.delete({
        where: {
          teacherId_classId_subjectId: {
            teacherId,
            classId,
            subjectId
          }
        }
      });
      return { success: true, data: result };
    } catch (error) {
      console.error("Error unassigning class from teacher:", error);
      return { success: false, error: error.message };
    }
  });
  ipcMain.handle("teacherClass:getByTeacher", async (event, teacherId) => {
    try {
      const teacherClasses = await prisma.teacherClass.findMany({
        where: { teacherId },
        include: {
          teacher: true,
          class: {
            include: {
              level: true
            }
          },
          subject: true
        },
        orderBy: [{ class: { name: "asc" } }, { subject: { name: "asc" } }]
      });
      return { success: true, data: teacherClasses };
    } catch (error) {
      console.error("Error getting teacher classes:", error);
      return { success: false, error: error.message };
    }
  });
  ipcMain.handle("teacherClass:getByClass", async (event, classId) => {
    try {
      const teacherClasses = await prisma.teacherClass.findMany({
        where: { classId },
        include: {
          teacher: true,
          class: {
            include: {
              level: true
            }
          },
          subject: true
        },
        orderBy: [{ teacher: { name: "asc" } }, { subject: { name: "asc" } }]
      });
      return { success: true, data: teacherClasses };
    } catch (error) {
      console.error("Error getting class teachers:", error);
      return { success: false, error: error.message };
    }
  });
  ipcMain.handle("teacherClass:getBySubjectAndClass", async (event, data) => {
    try {
      const { subjectId, classId } = data;
      const teacherClasses = await prisma.teacherClass.findMany({
        where: {
          subjectId,
          classId
        },
        include: {
          teacher: true,
          class: {
            include: {
              level: true
            }
          },
          subject: true
        }
      });
      return { success: true, data: teacherClasses };
    } catch (error) {
      console.error("Error getting teachers by subject and class:", error);
      return { success: false, error: error.message };
    }
  });
  ipcMain.handle("teacherClass:getOne", async (event, data) => {
    try {
      const { teacherId, classId, subjectId } = data;
      const teacherClass = await prisma.teacherClass.findUnique({
        where: {
          teacherId_classId_subjectId: {
            teacherId,
            classId,
            subjectId
          }
        },
        include: {
          teacher: true,
          class: {
            include: {
              level: true
            }
          },
          subject: true
        }
      });
      if (!teacherClass) {
        return {
          success: false,
          error: "Assignment not found"
        };
      }
      return { success: true, data: teacherClass };
    } catch (error) {
      console.error("Error getting teacher class:", error);
      return { success: false, error: error.message };
    }
  });
  ipcMain.handle("teacherClass:countByTeacher", async (event, teacherId) => {
    try {
      const count = await prisma.teacherClass.count({
        where: { teacherId }
      });
      return { success: true, data: { count } };
    } catch (error) {
      console.error("Error counting teacher classes:", error);
      return { success: false, error: error.message };
    }
  });
  ipcMain.handle("teacherClass:countByClass", async (event, classId) => {
    try {
      const count = await prisma.teacherClass.count({
        where: { classId }
      });
      return { success: true, data: { count } };
    } catch (error) {
      console.error("Error counting class teachers:", error);
      return { success: false, error: error.message };
    }
  });
  ipcMain.handle("teacherClass:getAll", async (event, data) => {
    try {
      const { page = 1, limit = 10 } = data || {};
      const skip = (page - 1) * limit;
      const [teacherClasses, total] = await Promise.all([
        prisma.teacherClass.findMany({
          include: {
            teacher: true,
            class: {
              include: {
                level: true
              }
            },
            subject: true
          },
          orderBy: [
            { teacher: { name: "asc" } },
            { class: { name: "asc" } },
            { subject: { name: "asc" } }
          ],
          skip,
          take: limit
        }),
        prisma.teacherClass.count()
      ]);
      return {
        success: true,
        data: {
          assignments: teacherClasses,
          total,
          page,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      console.error("Error getting all teacher classes:", error);
      return { success: false, error: error.message };
    }
  });
  ipcMain.handle("teacherClass:updateMaxHours", async (event, data) => {
    try {
      const { teacherId, classId, subjectId, maxHoursPerWeek } = data;
      const teacherClass = await prisma.teacherClass.update({
        where: {
          teacherId_classId_subjectId: {
            teacherId,
            classId,
            subjectId
          }
        },
        data: {
          maxHoursPerWeek
        },
        include: {
          teacher: true,
          class: {
            include: {
              level: true
            }
          },
          subject: true
        }
      });
      return { success: true, data: teacherClass };
    } catch (error) {
      console.error("Error updating teacher class max hours:", error);
      return { success: false, error: error.message };
    }
  });
  ipcMain.handle("teacherClass:canAssign", async (event, data) => {
    try {
      const { teacherId, classId, subjectId } = data;
      const teacherSubject = await prisma.teacherSubject.findUnique({
        where: {
          teacherId_subjectId: {
            teacherId,
            subjectId
          }
        }
      });
      if (!teacherSubject) {
        return {
          success: true,
          data: {
            canAssign: false,
            reason: "Teacher does not teach this subject"
          }
        };
      }
      const existing = await prisma.teacherClass.findUnique({
        where: {
          teacherId_classId_subjectId: {
            teacherId,
            classId,
            subjectId
          }
        }
      });
      if (existing) {
        return {
          success: true,
          data: {
            canAssign: false,
            reason: "Teacher is already assigned to this class for this subject"
          }
        };
      }
      return {
        success: true,
        data: {
          canAssign: true,
          reason: "Can assign"
        }
      };
    } catch (error) {
      console.error("Error checking if can assign:", error);
      return { success: false, error: error.message };
    }
  });
};
const setupIpcSubjectHandlers = () => {
  ipcMain.handle("subject:create", async (event, data) => {
    try {
      if (!data.name || typeof data.name !== "string") {
        return { success: false, error: "Subject name is required" };
      }
      const subject = await prisma.subject.create({
        data: {
          name: data.name.trim(),
          code: data.code ? data.code.trim() : null
        },
        include: {
          teachers: {
            include: {
              teacher: {
                select: {
                  id: true,
                  name: true,
                  email: true
                }
              }
            }
          }
        }
      });
      return { success: true, data: subject };
    } catch (error) {
      const errorMessage = error.message;
      if (errorMessage.includes("Unique constraint failed")) {
        return { success: false, error: "Subject name or code already exists" };
      }
      return { success: false, error: errorMessage };
    }
  });
  ipcMain.handle("subject:getById", async (event, subjectId) => {
    try {
      if (!subjectId || typeof subjectId !== "number") {
        return { success: false, error: "Invalid subject ID" };
      }
      const subject = await prisma.subject.findUnique({
        where: { id: subjectId },
        include: {
          teachers: {
            include: {
              teacher: {
                select: {
                  id: true,
                  name: true,
                  email: true
                }
              }
            }
          },
          timetables: {
            select: {
              id: true,
              dayOfWeek: true,
              class: { select: { id: true, name: true } },
              teacher: { select: { id: true, name: true } },
              classroom: { select: { id: true, name: true } },
              timeSlot: {
                select: { id: true, startTime: true, endTime: true }
              }
            }
          },
          levelSubjects: {
            include: {
              level: { select: { id: true, levelNumber: true, branch: true } }
            }
          }
        }
      });
      if (!subject) {
        return {
          success: false,
          error: `Subject with ID ${subjectId} not found`
        };
      }
      return { success: true, data: subject };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
  ipcMain.handle("subject:getAll", async (event, options2 = {}) => {
    try {
      const {
        skip = 0,
        take = 50,
        sortBy = "name",
        sortOrder = "asc",
        search = ""
      } = options2;
      const where = search ? {
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { code: { contains: search, mode: "insensitive" } }
        ]
      } : {};
      const [subjects, total] = await Promise.all([
        prisma.subject.findMany({
          where,
          skip,
          take,
          orderBy: { [sortBy]: sortOrder },
          include: {
            _count: {
              select: {
                teachers: true,
                timetables: true,
                levelSubjects: true
              }
            }
          }
        }),
        prisma.subject.count({ where })
      ]);
      return {
        success: true,
        data: subjects,
        total,
        skip,
        take
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
  ipcMain.handle("subject:update", async (event, subjectId, data) => {
    try {
      if (!subjectId || typeof subjectId !== "number") {
        return { success: false, error: "Invalid subject ID" };
      }
      const existingSubject = await prisma.subject.findUnique({
        where: { id: subjectId }
      });
      if (!existingSubject) {
        return {
          success: false,
          error: `Subject with ID ${subjectId} not found`
        };
      }
      const updateData = {};
      if (data.name !== void 0) {
        if (typeof data.name !== "string" || !data.name.trim()) {
          return { success: false, error: "Subject name cannot be empty" };
        }
        updateData.name = data.name.trim();
      }
      if (data.code !== void 0) {
        updateData.code = data.code ? data.code.trim() : null;
      }
      const subject = await prisma.subject.update({
        where: { id: subjectId },
        data: updateData,
        include: {
          teachers: {
            include: {
              teacher: {
                select: {
                  id: true,
                  name: true,
                  email: true
                }
              }
            }
          },
          levelSubjects: {
            include: {
              level: { select: { id: true, levelNumber: true, branch: true } }
            }
          }
        }
      });
      return { success: true, data: subject };
    } catch (error) {
      const errorMessage = error.message;
      if (errorMessage.includes("Unique constraint failed")) {
        return { success: false, error: "Subject name or code already exists" };
      }
      return { success: false, error: errorMessage };
    }
  });
  ipcMain.handle("subject:delete", async (event, subjectId) => {
    try {
      if (!subjectId || typeof subjectId !== "number") {
        return { success: false, error: "Invalid subject ID" };
      }
      const subject = await prisma.subject.findUnique({
        where: { id: subjectId },
        include: {
          _count: {
            select: {
              teachers: true,
              timetables: true,
              levelSubjects: true,
              teacherClasses: true
            }
          }
        }
      });
      if (!subject) {
        return {
          success: false,
          error: `Subject with ID ${subjectId} not found`
        };
      }
      if (subject._count.teachers > 0 || subject._count.timetables > 0 || subject._count.levelSubjects > 0 || subject._count.teacherClasses > 0) {
        return {
          success: false,
          error: "Cannot delete subject that is assigned to teachers, classes, or timetables",
          inUse: {
            teachers: subject._count.teachers,
            timetables: subject._count.timetables,
            levels: subject._count.levelSubjects,
            classes: subject._count.teacherClasses
          }
        };
      }
      await prisma.subject.delete({
        where: { id: subjectId }
      });
      return { success: true, message: "Subject deleted successfully" };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
  ipcMain.handle("subject:getByLevel", async (event, levelId) => {
    try {
      if (!levelId || typeof levelId !== "number") {
        return { success: false, error: "Invalid level ID" };
      }
      const levelSubjects = await prisma.levelSubject.findMany({
        where: { levelId },
        include: {
          subject: {
            select: {
              id: true,
              name: true,
              code: true
            }
          }
        },
        orderBy: {
          subject: { name: "asc" }
        }
      });
      return {
        success: true,
        data: levelSubjects,
        count: levelSubjects.length
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
  ipcMain.handle("subject:getByTeacher", async (event, teacherId) => {
    try {
      if (!teacherId || typeof teacherId !== "number") {
        return { success: false, error: "Invalid teacher ID" };
      }
      const teacher = await prisma.teacher.findUnique({
        where: { id: teacherId }
      });
      if (!teacher) {
        return {
          success: false,
          error: `Teacher with ID ${teacherId} not found`
        };
      }
      const teacherSubjects = await prisma.teacherSubject.findMany({
        where: { teacherId },
        include: {
          subject: {
            select: {
              id: true,
              name: true,
              code: true
            }
          }
        },
        orderBy: {
          subject: { name: "asc" }
        }
      });
      return {
        success: true,
        data: teacherSubjects,
        count: teacherSubjects.length
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
  ipcMain.handle(
    "subject:bulkCreate",
    async (event, subjects) => {
      try {
        if (!Array.isArray(subjects) || subjects.length === 0) {
          return { success: false, error: "Invalid subjects array" };
        }
        for (const subject of subjects) {
          if (!subject.name || typeof subject.name !== "string") {
            return { success: false, error: "All subjects must have a name" };
          }
        }
        const created = await prisma.subject.createMany({
          data: subjects.map((s) => ({
            name: s.name.trim(),
            code: s.code ? s.code.trim() : null
          })),
          skipDuplicates: true
        });
        return {
          success: true,
          message: `${created.count} subjects created`,
          count: created.count
        };
      } catch (error) {
        return { success: false, error: error.message };
      }
    }
  );
  ipcMain.handle("subject:search", async (event, query, limit = 10) => {
    try {
      if (!query || typeof query !== "string") {
        return { success: false, error: "Search query is required" };
      }
      const subjects = await prisma.subject.findMany({
        where: {
          OR: [
            { name: { contains: query, mode: "insensitive" } },
            { code: { contains: query, mode: "insensitive" } }
          ]
        },
        take: limit,
        orderBy: { name: "asc" }
      });
      return {
        success: true,
        data: subjects,
        count: subjects.length
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
};
createRequire(import.meta.url);
const __dirname$1 = path__default.dirname(fileURLToPath(import.meta.url));
process.env.APP_ROOT = path__default.join(__dirname$1, "..");
const VITE_DEV_SERVER_URL = process.env["VITE_DEV_SERVER_URL"];
const MAIN_DIST = path__default.join(process.env.APP_ROOT, "dist-electron");
const RENDERER_DIST = path__default.join(process.env.APP_ROOT, "dist");
process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path__default.join(process.env.APP_ROOT, "public") : RENDERER_DIST;
let win;
function createWindow() {
  win = new BrowserWindow({
    icon: path__default.join(process.env.VITE_PUBLIC, "electron-vite.svg"),
    webPreferences: {
      preload: path__default.join(__dirname$1, "preload.mjs")
    },
    title: "Education-101",
    width: 1200,
    height: 800,
    minWidth: 1e3,
    // minimum width
    minHeight: 600
    // minimum height
  });
  const menu = Menu.buildFromTemplate(menuTemplate);
  Menu.setApplicationMenu(menu);
  setUpTeacher();
  setupIpcTeacherSubjectsHandlers();
  setupIpcLevelSubjectsHandlers();
  setupIpcTeacherAvailabilityHandlers();
  setupTeacherClassHandlers();
  setupIpcSubjectHandlers();
  win.webContents.on("did-finish-load", () => {
    win == null ? void 0 : win.webContents.send("main-process-message", (/* @__PURE__ */ new Date()).toLocaleString());
  });
  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL);
  } else {
    win.loadFile(path__default.join(RENDERER_DIST, "index.html"));
  }
}
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
    win = null;
  }
});
app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
const menuTemplate = [
  {
    label: "File",
    submenu: [
      {
        label: "Reload",
        accelerator: "CmdOrCtrl+R",
        click: (_, win2) => win2 == null ? void 0 : win2.reload()
      },
      {
        label: "Close",
        accelerator: "CmdOrCtrl+Q",
        click: () => app.quit()
      }
    ]
  },
  {
    label: "View",
    submenu: [{ role: "togglefullscreen" }, { role: "toggleDevTools" }]
  },
  {
    label: "Help",
    submenu: [
      {
        label: "About",
        click: () => {
          console.log("About clicked");
        }
      }
    ]
  }
];
app.whenReady().then(createWindow);
export {
  MAIN_DIST,
  RENDERER_DIST,
  VITE_DEV_SERVER_URL
};
