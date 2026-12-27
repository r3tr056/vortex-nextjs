// One full model and one paper shadow for each platform. All scenes share them.
import { Craft, Shade } from './craft.js';

export const crafts = {};
export const craft = (name) => (crafts[name] ??= new Craft(name));
const shades = {};
export const shade = (name) => (shades[name] ??= new Shade(craft(name)));
export const hideShades = () => Object.values(shades).forEach((s) => (s.plane.visible = false));
