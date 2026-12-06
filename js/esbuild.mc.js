const esbuild = require("esbuild");
const fs = require("fs");
const path = require("path");

/**
 * 构建「方块平原」独立 bundle。
 *
 * 原生产物：app/assets/js/mc.js（由 pack-all 打成 mc.zip）
 * Web 产物：app/web/mc.js + app/web/mc/（静态游戏资源）
 *
 * 与主 bundle 保持一致：ESM/neutral、React production CJS 别名、
 * fuickjs 指向框架 dist。
 */
async function build() {
  const isProd = !process.argv.includes("--watch");
  const reactPath = isProd
    ? "node_modules/react/cjs/react.production.js"
    : "node_modules/react/cjs/react.development.js";
  const reconcilerPath = isProd
    ? "node_modules/react-reconciler/cjs/react-reconciler.production.js"
    : "node_modules/react-reconciler/cjs/react-reconciler.development.js";
  const schedulerPath = isProd
    ? "node_modules/scheduler/cjs/scheduler.production.js"
    : "node_modules/scheduler/cjs/scheduler.development.js";

  const commonOptions = {
    bundle: true,
    platform: "neutral",
    format: "esm",
    target: "es2020",
    minify: false,
    sourcemap: !isProd,
    loader: { ".ts": "ts", ".tsx": "tsx" },
    mainFields: ["module", "main"],
    define: {
      "process.env.NODE_ENV": isProd ? '"production"' : '"development"',
      global: "globalThis",
    },
    banner: {
      js: `var process=process||{env:{NODE_ENV:\"${isProd ? "production" : "development"}\"}};if(typeof console===\"undefined\"){globalThis.console={log:function(){if(typeof print==='function')print([].slice.call(arguments).join(' '));},error:function(){if(typeof print==='function')print('[ERROR] '+[].slice.call(arguments).join(' '));},warn:function(){if(typeof print==='function')print('[WARN] '+[].slice.call(arguments).join(' '));},debug:function(){if(typeof print==='function')print('[DEBUG] '+[].slice.call(arguments).join(' '));}};}`,
    },
    alias: {
      react: path.resolve(__dirname, reactPath),
      "react-reconciler": path.resolve(__dirname, reconcilerPath),
      scheduler: path.resolve(__dirname, schedulerPath),
      fuickjs: path.resolve(
        __dirname,
        "../../fuickjs_framework/fuickjs/dist/index.js",
      ),
      "@fuickjs-community/web_view": path.resolve(
        __dirname,
        "../../fuickjs_community/web_view/dist/index.js",
      ),
    },
  };

  if (process.argv.includes("--watch")) {
    const ctx = await esbuild.context({
      ...commonOptions,
      entryPoints: ["src/mc/index.tsx"],
      outfile: "dist/mc.js",
    });
    await ctx.watch();
    console.log("Watching mc bundle...");
    return;
  }

  console.log("Building mc bundle...");
  await esbuild.build({
    ...commonOptions,
    entryPoints: ["src/mc/index.tsx"],
    outfile: "dist/mc.js",
  });

  const jsDest = path.resolve(__dirname, "../app/assets/js/mc.js");
  fs.mkdirSync(path.dirname(jsDest), { recursive: true });
  fs.copyFileSync(path.resolve(__dirname, "dist/mc.js"), jsDest);
  console.log(`Copied bundle to ${jsDest}`);

  // Web 版：Flutter Web 通过 <script src> 加载 IIFE bundle；游戏资源走同源静态目录。
  try {
    await esbuild.build({
      ...commonOptions,
      platform: "browser",
      format: "iife",
      sourcemap: false,
      mainFields: ["browser", "module", "main"],
      entryPoints: ["src/mc/index.tsx"],
      outfile: path.resolve(__dirname, "../app/web/mc.js"),
    });

    const webDir = path.resolve(__dirname, "../app/web/mc");
    fs.rmSync(webDir, { recursive: true, force: true });
    fs.cpSync(path.resolve(__dirname, "assets/mc"), webDir, {
      recursive: true,
    });
    console.log(`Web bundle + assets → ${webDir}`);
  } catch (e) {
    console.warn("[web] skipped mc web build:", e?.message ?? e);
  }
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
