import {copyFileSync, mkdirSync} from 'node:fs';
const target=process.argv[2]||'dist/15';
mkdirSync(target,{recursive:true});
copyFileSync('node_modules/@supabase/supabase-js/dist/umd/supabase.js',target+'/supabase.js');
