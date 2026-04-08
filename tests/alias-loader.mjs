import { pathToFileURL } from "node:url";
import { resolve as resolvePath } from "node:path";
import { existsSync, readFileSync } from "node:fs";
import ts from "typescript";

function resolveTsPath(basePath) {
  if (existsSync(basePath)) {
    return basePath;
  }
  if (existsSync(`${basePath}.ts`)) {
    return `${basePath}.ts`;
  }
  if (existsSync(`${basePath}.tsx`)) {
    return `${basePath}.tsx`;
  }
  return basePath;
}

export async function resolve(specifier, context, defaultResolve) {
  if (specifier.startsWith("@/")) {
    const filePath = resolveTsPath(resolvePath(process.cwd(), "src", specifier.slice(2)));
    return defaultResolve(pathToFileURL(filePath).href, context, defaultResolve);
  }

  return defaultResolve(specifier, context, defaultResolve);
}

export async function load(url, context, defaultLoad) {
  if (url.endsWith(".ts") || url.endsWith(".tsx")) {
    const source = readFileSync(new URL(url), "utf8");
    const transpiled = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
      },
      fileName: url,
    });

    return {
      format: "module",
      source: transpiled.outputText,
      shortCircuit: true,
    };
  }

  return defaultLoad(url, context, defaultLoad);
}
