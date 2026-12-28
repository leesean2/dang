// GitHub Pages(leesean2.github.io/dang)에 올리는 정적 내보내기. 응답 헤더는 못 정해 CSP만 layout의 meta로 넣는다.
export default {
  output: "export",
  basePath: "/dang",
  trailingSlash: true,
  turbopack: { root: import.meta.dirname },
};
