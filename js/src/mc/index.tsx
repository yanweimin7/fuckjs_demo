import React from "react";
import { Container, Router, Runtime, SafeArea, Scaffold, Text } from "fuickjs";
import { WebView } from "@fuickjs-community/web_view";

/**
 * 从 bundle 解压根目录定位内嵌的游戏入口。
 *
 * 原生端：__FUICK_BUNDLE__.root 是签名 zip 的解压目录，
 * 资源位于 <root>/assets/index.html，WebView 以 file:// 加载。
 * Web 端：没有 bundle root，游戏文件由构建脚本复制到 web/mc/，
 * 以相对路径交给 iframe。
 */
function resolveGameUrl(): string {
  const info = (globalThis as { __FUICK_BUNDLE__?: { root?: string | null } })
    .__FUICK_BUNDLE__;
  const root = info?.root;

  if (root) {
    let dir = root.replace(/\\/g, "/").replace(/\/+$/, "");
    if (!dir.startsWith("/")) dir = `/${dir}`;
    return `file://${encodeURI(dir)}/assets/index.html`;
  }

  if (typeof window !== "undefined") return "mc/index.html";
  return "";
}

function GamePage() {
  const url = resolveGameUrl();

  if (!url) {
    return (
      <Scaffold backgroundColor="#142316">
        <SafeArea>
          <Container alignment="center" padding={24} width={9999}>
            <Text
              text="游戏资源未就绪：请重新安装包含 mc bundle 的无界版本。"
              color="#f3ead9"
              fontSize={15}
              textAlign="center"
            />
          </Container>
        </SafeArea>
      </Scaffold>
    );
  }

  return (
    <Scaffold backgroundColor="#142316">
      <SafeArea>
        <WebView
          url={url}
          refId="mc-game"
          javaScriptEnabled={true}
          onLoadError={(info) => console.error("[mc] webview load error:", info)}
        />
      </SafeArea>
    </Scaffold>
  );
}

function initApp() {
  try {
    Runtime.configure({ prewarm: false, prewarmMs: 50 });
    Runtime.bindGlobals();
    Router.register("/", () => React.createElement(GamePage));
    console.log("MC App Initialized");
  } catch (e) {
    console.error("initApp error:", e);
  }
}

// QuickJS 以脚本方式加载 bundle，不支持 ESM 的 export 语句。
// 与主入口 src/index.ts 保持一致：挂到全局并立即初始化。
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(globalThis as any).initApp = initApp;
initApp();
