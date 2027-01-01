// Feste Stile. Zuschnitt, Masken, Retusche und Ebenen gehören zum einzelnen Foto und bleiben unberührt.
import {ZAHLEN} from './xmp.js';
export const STILE={
  Tageslicht:{Exposure2012:.45,Contrast2012:10,Highlights2012:-45,Shadows2012:24,Whites2012:10,Blacks2012:-12,Texture:6,Clarity2012:3,IncrementalTemperature:1,IncrementalTint:-26,Vibrance:4,
    HueAdjustmentRed:30,HueAdjustmentMagenta:25,SaturationAdjustmentOrange:-16,SaturationAdjustmentRed:-24,SaturationAdjustmentMagenta:-15,SaturationAdjustmentPurple:-45,SaturationAdjustmentBlue:-22,LuminanceAdjustmentOrange:8,LuminanceAdjustmentRed:8,
    Sharpness:32,SharpenRadius:1,ColorNoiseReduction:15},
  Editorial:{Exposure2012:.38,Contrast2012:34,Highlights2012:-50,Shadows2012:14,Whites2012:16,Blacks2012:-26,Texture:8,Clarity2012:8,IncrementalTemperature:-9,IncrementalTint:-24,Vibrance:-8,Saturation:-10,
    HueAdjustmentRed:25,HueAdjustmentMagenta:25,SaturationAdjustmentOrange:-16,SaturationAdjustmentRed:-20,SaturationAdjustmentMagenta:-25,SaturationAdjustmentPurple:-65,SaturationAdjustmentBlue:-25,LuminanceAdjustmentOrange:8,LuminanceAdjustmentRed:6,
    SplitToningShadowHue:215,SplitToningShadowSaturation:10,SplitToningHighlightHue:42,SplitToningHighlightSaturation:6,PostCropVignetteAmount:-16,PostCropVignetteMidpoint:45,PostCropVignetteFeather:90,
    Sharpness:35,SharpenRadius:1,ColorNoiseReduction:15},
};
// Alle Regler, die irgendein Stil benutzt, werden gesetzt. So bleibt beim Wechsel nichts vom vorigen Stil hängen.
const REGLER=[...new Set(Object.values(STILE).flatMap(Object.keys))];
export function mitStil(s,name){const n={...s};for(const k of REGLER) n[k]=STILE[name][k]??ZAHLEN[k];return n}
export const istStil=(s,name)=>REGLER.every(k=>s[k]===(STILE[name][k]??ZAHLEN[k]));
