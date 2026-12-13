import {writeFile} from 'node:fs/promises'
import {cityPlan} from '../src/cityPlan.js'
// Run node scripts/export-city-plan.mjs before importing the new districts in Godot.
// Road w/d are X/Z lengths. Lot rotation is yaw in radians. Coordinates are metres.
const plan=cityPlan()
await writeFile(new URL('../godot/city-plan.json',import.meta.url),JSON.stringify({
  version:1,units:'m',up:'Y',...plan
})+'\n')
for(const [kind,list] of Object.entries(plan))console.log(kind,list.length)
