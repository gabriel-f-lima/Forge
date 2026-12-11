// A versão "light" do hls.js (sem legendas nem DRM) não declara tipos próprios no package.json;
// é a mesma classe da versão completa.
declare module "hls.js/light" {
  export { default } from "hls.js";
}
