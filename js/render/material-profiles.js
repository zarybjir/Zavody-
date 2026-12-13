// Pouze data: testovatelné v Node bez WebGL. Reliéf nemění geometrii ani kolize.
export const PROFILES = {
  "cookie": {
    "specular": 1511435,
    "shininess": 8,
    "bump": 0.08
  },
  "waffle": {
    "specular": 2103052,
    "shininess": 12,
    "bump": 0.1
  },
  "ground": {
    "specular": 1054220,
    "shininess": 7,
    "bump": 0.055
  },
  "ice": {
    "specular": 10536921,
    "shininess": 115,
    "bump": 0.018
  },
  "cream": {
    "specular": 3944488,
    "shininess": 26,
    "bump": 0.025
  },
  "caramel": {
    "specular": 10116401,
    "shininess": 84,
    "bump": 0.025
  },
  "chocolate": {
    "specular": 10971971,
    "shininess": 76,
    "bump": 0
  },
  "jelly": {
    "specular": 12110282,
    "shininess": 105,
    "bump": 0
  },
  "candy": {
    "specular": 5592405,
    "shininess": 55,
    "bump": 0
  },
  "cake": {
    "specular": 3153944,
    "shininess": 17,
    "bump": 0
  },
  "foliage": {
    "specular": 1648672,
    "shininess": 14,
    "bump": 0
  },
  "fabric": {
    "specular": 2368548,
    "shininess": 9,
    "bump": 0
  },
  "house": {
    "specular": 3680288,
    "shininess": 19,
    "bump": 0
  }
};
export const SURFACE_PROFILE = ['cookie', 'ice', 'ground', 'caramel', 'cream'];
export const DECOR_PROFILE = {
  "mCup": "cake",
  "mCone": "cream",
  "mLolly": "candy",
  "mMound": "jelly",
  "mCake": "cake",
  "mCookie": "cookie",
  "mCookies": "cookie",
  "s-dort": "cake",
  "s-livance": "cake",
  "s-muffin": "cake",
  "s-nanuk": "ice",
  "s-pohar": "cream",
  "s-tresne": "jelly",
  "s-jahoda": "jelly",
  "s-kobliha": "cake",
  "cupBase": "cookie",
  "cupTop": "cream",
  "waffle": "waffle",
  "cake": "cake",
  "icing": "cream",
  "mound": "jelly",
  "drop": "jelly",
  "bean": "jelly",
  "kiss": "cream",
  "ball": "candy",
  "stick": "candy",
  "head": "candy"
};
export const profileOf = name => PROFILES[name] || PROFILES.candy;
export const decorProfile = name => DECOR_PROFILE[name] || 'candy';
export function materialOptions(name, quality, map = null, bump = true) {
  const p = profileOf(name);
  if (quality === 'low') return {map};
  const out = {map, specular:p.specular, shininess:p.shininess};
  if (quality === 'high' && map && bump && p.bump > 0) Object.assign(out,{bumpMap:map,bumpScale:p.bump});
  return out;
}
