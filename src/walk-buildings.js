import {dataVersion} from './metro-grid.js'

// The compact walk layer omits floor counts. Both game controls use the
// same source rows and the same world-space footprints.
export async function tallBuildings({id,x,z},minFloors){
 const file=id==='c'?'map':'tiles/'+id
 const response=await fetch('./'+file+'.json'+dataVersion)
 if(!response.ok)throw Error(response.status)
 const {buildings}=await response.json()
 return buildings.filter(([,floors])=>floors>=minFloors)
  .map(([poly])=>poly.map(([a,b])=>[a+x,b+z]))
}
