/** Publish only the Worker in the personal Cloudflare account. */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
const cli='node_modules/.bin/wrangler'
const env={...process.env,WRANGLER_SEND_METRICS:'false'}
const dry=process.argv.includes('--dry-run')
const config=JSON.parse(readFileSync('wrangler.jsonc','utf8'))
if(config.name!=='canberra-through-time'||config.assets?.directory!=='./dist'||config.main!=='worker/index.ts')throw Error('Unexpected Worker target')
if(!dry){
 const details=JSON.parse(execFileSync(cli,['whoami','--json'],{encoding:'utf8',env}))
 const personal=details.accounts.filter(a=>a.name.includes('@')&&a.name.includes('Account'))
 if(personal.length!==1||env.CLOUDFLARE_ACCOUNT_ID&&env.CLOUDFLARE_ACCOUNT_ID!==personal[0].id){
   throw Error('Wrangler could not confirm the personal account. Check wrangler whoami and CLOUDFLARE_ACCOUNT_ID.')
 }
 env.CLOUDFLARE_ACCOUNT_ID=personal[0].id
}
const html=readFileSync('dist/index.html','utf8')
if(!/name="canberra-score" content="\/score\/[0-9a-f]{12}\/"/.test(html))throw Error('Expected a scored site. Use pnpm run build:site first.')
execFileSync(cli,['deploy','--config','wrangler.jsonc',...(dry?['--dry-run']:[])],{env,stdio:'inherit'})

