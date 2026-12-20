import tailwind from "@tailwindcss/vite";
import { viteSingleFile } from "vite-plugin-singlefile";
export default { base: "./", plugins: [tailwind(), viteSingleFile()] };
