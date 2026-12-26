import type { MountainDefinition } from '../types/mountain';
import { montserratMountain } from './montserrat';
import { penalaraMountain } from './penalara';
import { benNevisMountain } from './benNevis';
import { teideMountain } from './teide';
import { mulhacenMountain } from './mulhacen';
import { pedraforcaMountain } from './pedraforca';
import { etnaMountain } from './etna';
import { triglavMountain } from './triglav';
import { anetoMountain } from './aneto';
import { naranjoMountain } from './naranjo';
import { treCimeMountain } from './treCime';
import { montBlancMountain } from './montBlanc';
import { matterhornMountain } from './matterhorn';
import { eigerMountain } from './eiger';

export const ALL_MOUNTAINS: MountainDefinition[] = [
  montserratMountain,
  penalaraMountain,
  benNevisMountain,
  teideMountain,
  mulhacenMountain,
  pedraforcaMountain,
  etnaMountain,
  triglavMountain,
  anetoMountain,
  naranjoMountain,
  treCimeMountain,
  montBlancMountain,
  matterhornMountain,
  eigerMountain,
].sort((a, b) => a.order - b.order);

export function getMountainById(id: string): MountainDefinition | undefined {
  return ALL_MOUNTAINS.find((m) => m.id === id);
}

export function getNextMountain(currentId: string): MountainDefinition | undefined {
  const idx = ALL_MOUNTAINS.findIndex((m) => m.id === currentId);
  if (idx < 0 || idx + 1 >= ALL_MOUNTAINS.length) return undefined;
  return ALL_MOUNTAINS[idx + 1];
}
