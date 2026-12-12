import {vesper} from './vesper.js'
import {silk} from './silk.js'
import {saint} from './saint.js'
import {poses} from './ink.js'
import {prowler} from './prowler.js'
import {moth} from './moth.js'
import {cairn} from './cairn.js'
import {hart} from './hart.js'
const painters={vesper,silk,saint,hart,fox:prowler,moth,cairn}
export function beast(m,tick){
  return painters[m.kind](m,poses(m,tick),tick)
}
