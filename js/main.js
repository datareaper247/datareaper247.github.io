// Entry point for both pages. Every part does nothing where its markup is absent.
import {townClock} from './clock.js';
import {conveyor} from './conveyor.js';
import {gallery} from './gallery.js';
import {circuit} from './labs/circuit.js';
import {garden} from './labs/garden.js';
import {loop} from './labs/loop.js';
import {slits} from './labs/slits.js';
import {navigation} from './nav.js';
import {scenes} from './scenes.js';
import {voyage} from './voyage.js';

const LABS = {circuit, slits, loop};

navigation();
townClock();
gallery();
scenes();
voyage();
for (const view of document.querySelectorAll('[data-lab]')) LABS[view.dataset.lab]?.(view);
for (const view of document.querySelectorAll('[data-scene="garden"]')) garden(view);
for (const toy of document.querySelectorAll('[data-toy="conveyor"]')) conveyor(toy);
