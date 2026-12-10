import {build} from 'esbuild';
import {copyFile} from 'node:fs/promises';
import {frontendBuildDefines} from './frontend-build-defines.mjs';

const publicBuild=process.env.VERCEL==='1'||process.env.LEARN_PUBLIC_BUILD==='1';
const learnPreviewLogin=process.env.VERCEL_ENV==='preview'||(!publicBuild&&process.env.LEARN_PREVIEW_LOGIN==='1');
const learnPreviewUsername=learnPreviewLogin?'matheus':'';
const learnPreviewPassword=learnPreviewLogin?'matheus':'';
const omitLocalPreviewContent=publicBuild?{
 name:'omit-local-preview-content',
 setup(context){
  context.onResolve({filter:/^\.\/(?:progression-v17-page|reading-b1-v16)$/},args=>
   args.importer.replaceAll('\\','/').endsWith('/frontend/src/learn/page.ts')
    ?{path:args.path,namespace:'learn-public-preview-disabled'}
    :undefined);
  context.onLoad({filter:/.*/,namespace:'learn-public-preview-disabled'},()=>({contents:'',loader:'js'}));
 },
}:undefined;

await Promise.all([
  build({entryPoints:['frontend/src/main.ts'],bundle:true,minify:true,outfile:'dist/bundle.js',define:frontendBuildDefines({publicBuild})}),
 build({entryPoints:['frontend/src/learn/page.ts'],bundle:true,format:'esm',minify:true,outfile:'dist/learn.js',define:{__2T_PUBLIC_BUILD__:JSON.stringify(publicBuild),__2T_LEARN_PREVIEW_LOGIN__:JSON.stringify(learnPreviewLogin),__2T_LEARN_PREVIEW_USERNAME__:JSON.stringify(learnPreviewUsername),__2T_LEARN_PREVIEW_PASSWORD__:JSON.stringify(learnPreviewPassword)},plugins:omitLocalPreviewContent?[omitLocalPreviewContent]:[]}),
 build({entryPoints:['frontend/src/mind/book-reader.ts'],bundle:true,format:'esm',minify:true,outfile:'dist/book-reader.js',define:frontendBuildDefines({publicBuild})}),
]);
await copyFile('node_modules/pdfjs-dist/build/pdf.worker.min.mjs','dist/pdf.worker.min.mjs');
await copyFile('node_modules/pdfjs-dist/LICENSE','dist/pdfjs-LICENSE.txt');
