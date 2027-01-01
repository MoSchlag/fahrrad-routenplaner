// Mitgelieferte Stile; was hier fehlt, steht beim Anwenden auf null. Eigene Stile liegen in ordnung.js.
export const STILE={
  Tageslicht:{Exposure2012:.45,Contrast2012:10,Highlights2012:-45,Shadows2012:24,Whites2012:10,Blacks2012:-12,Texture:6,Clarity2012:3,IncrementalTemperature:1,IncrementalTint:-26,Vibrance:4,
    HueAdjustmentRed:30,HueAdjustmentMagenta:25,SaturationAdjustmentOrange:-16,SaturationAdjustmentRed:-24,SaturationAdjustmentMagenta:-15,SaturationAdjustmentPurple:-45,SaturationAdjustmentBlue:-22,LuminanceAdjustmentOrange:8,LuminanceAdjustmentRed:8,
    Sharpness:32,SharpenRadius:1,ColorNoiseReduction:15},
  Editorial:{Exposure2012:.38,Contrast2012:34,Highlights2012:-50,Shadows2012:14,Whites2012:16,Blacks2012:-26,Texture:8,Clarity2012:8,IncrementalTemperature:-9,IncrementalTint:-24,Vibrance:-8,Saturation:-10,
    HueAdjustmentRed:25,HueAdjustmentMagenta:25,SaturationAdjustmentOrange:-16,SaturationAdjustmentRed:-20,SaturationAdjustmentMagenta:-25,SaturationAdjustmentPurple:-65,SaturationAdjustmentBlue:-25,LuminanceAdjustmentOrange:8,LuminanceAdjustmentRed:6,
    SplitToningShadowHue:215,SplitToningShadowSaturation:10,SplitToningHighlightHue:42,SplitToningHighlightSaturation:6,PostCropVignetteAmount:-16,PostCropVignetteMidpoint:45,PostCropVignetteFeather:90,
    Sharpness:35,SharpenRadius:1,ColorNoiseReduction:15},
  // warm, weich und hell: geschützte Lichter für weiße Kleider, leicht angehobene Tiefen, ruhiges Grün
  Hochzeit:{Exposure2012:.42,Contrast2012:8,Highlights2012:-52,Shadows2012:20,Whites2012:14,Blacks2012:-16,Clarity2012:-3,IncrementalTemperature:8,IncrementalTint:-12,Vibrance:6,Saturation:-4,
    kurven:{rgb:[[0,6],[64,64],[192,200],[255,253]],r:[[0,0],[255,255]],g:[[0,0],[255,255]],b:[[0,0],[255,255]]},
    HueAdjustmentGreen:-12,SaturationAdjustmentGreen:-28,SaturationAdjustmentYellow:-14,SaturationAdjustmentBlue:-12,SaturationAdjustmentPurple:-42,SaturationAdjustmentMagenta:-18,SaturationAdjustmentRed:-14,HueAdjustmentRed:10,LuminanceAdjustmentOrange:7,LuminanceAdjustmentGreen:6,
    SplitToningShadowHue:30,SplitToningShadowSaturation:5,SplitToningHighlightHue:44,SplitToningHighlightSaturation:8,PostCropVignetteAmount:-7,PostCropVignetteMidpoint:45,PostCropVignetteFeather:95,
    Sharpness:30,SharpenRadius:1,ColorNoiseReduction:15},
  // kräftiger Himmel, offene Schatten, viel Zeichnung: für Landschaften und Panoramen
  'HDR-Look':{Exposure2012:.05,Contrast2012:8,Highlights2012:-72,Shadows2012:52,Whites2012:22,Blacks2012:-22,Texture:16,Clarity2012:26,Dehaze:10,Vibrance:24,Saturation:3,SaturationAdjustmentBlue:6,LuminanceAdjustmentBlue:-10,LuminanceAdjustmentAqua:-5,Sharpness:40,SharpenRadius:1,ColorNoiseReduction:20},
  'Hochzeit Schwarzweiß':{ConvertToGrayscale:true,Exposure2012:.2,Contrast2012:14,Highlights2012:-42,Shadows2012:20,Whites2012:12,Blacks2012:-16,Clarity2012:4,GrayMixerOrange:12,GrayMixerRed:6,GrayMixerYellow:6,GrayMixerBlue:-12,GrayMixerGreen:-6,
    kurven:{rgb:[[0,8],[255,253]],r:[[0,0],[255,255]],g:[[0,0],[255,255]],b:[[0,0],[255,255]]},SplitToningShadowHue:35,SplitToningShadowSaturation:5,SplitToningHighlightHue:42,SplitToningHighlightSaturation:4,
    PostCropVignetteAmount:-12,PostCropVignetteMidpoint:45,PostCropVignetteFeather:95,GrainAmount:10,Sharpness:32,SharpenRadius:1,ColorNoiseReduction:15},
};
