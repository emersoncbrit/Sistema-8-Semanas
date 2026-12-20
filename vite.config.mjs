import { readdirSync } from "node:fs";
import tailwind from "@tailwindcss/vite";
import { viteSingleFile } from "vite-plugin-singlefile";
export default {
  define: { __EXERCISES__: JSON.stringify(readdirSync("./public/exercicios")) },
  base: "./",
  plugins: [tailwind(), viteSingleFile()],
};
