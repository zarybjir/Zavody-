// Úchyty na modelech aut (assets/models/vuz-*.glb) v souřadnicích auta, předek +z. Změřeno na sítích modelů, hlídá tests/auta.js.
// dz posun korby, seat výška sedáku, driver poloha jezdce, wheels [x vpředu, z vpředu, x vzadu, z vzadu], wheel volant [y, z, sklon],
// brake brzdová světla [x, y, z], lamps kontrolky turba [y, z od středu ven, x první dvojice], jet výfuky [x, y, z], pipes = výfuky kreslí hra,
// mast pata antény [x, y, z], tint = růžová poleva dostane barvu jezdce
export const FIT={
  1:{model:'vuz-kobliha',dz:-0.05,seat:0.76,driver:-0.05,wheels:[0.74,0.56,0.7,-0.56],wheel:[1.04,0.41,0.8],brake:[0.3,0.52,-0.783],lamps:[0.62,-0.837,-0.819,-0.825,0.055],jet:[0.17,0.76,-0.831],pipes:true,mast:[0.33,0.877,-0.55],tint:true},
  2:{model:'vuz-rolada',dz:0,seat:0.83,driver:-0.1,wheels:[0.7,0.6,0.7,-0.6],wheel:[1.11,0.36,0.8],brake:[0.32,0.55,-0.84],lamps:[0.7,-0.852,-0.852,-0.852,0.055],jet:[0.24,0.86,-0.905],pipes:true,mast:[0.3,0.922,-0.66],tint:true},
  3:{model:'vuz-dortik',dz:-0.1,seat:0.87,driver:-0.08,wheels:[0.74,0.58,0.68,-0.52],wheel:[1.15,0.38,0.8],brake:[0.32,0.5,-0.795],lamps:[0.62,-0.896,-0.877,-0.835,0.055],jet:[0.2,0.8,-0.893],pipes:true,mast:[0.4,0.927,-0.55],tint:true},
  4:{model:'vuz-makronka',dz:-0.08,seat:0.89,driver:-0.06,wheels:[0.76,0.58,0.72,-0.56],wheel:[1.126,0.4,0.8],brake:[0.3,0.55,-0.894],lamps:[0.7,-0.967,-0.949,-0.901,0.055],jet:[0.13,0.8,-1.08],pipes:false,mast:[0.35,0.879,-0.58],tint:true},
  5:{model:'vuz-kornout',dz:0,seat:0.83,driver:-0.13,wheels:[0.72,0.62,0.56,-0.54],wheel:[1.198,0.33,0.8],brake:[0.19,0.58,-0.635],lamps:[0.7,-0.577,-0.534,-0.446,0.03],jet:[0.1,0.38,-1.1],pipes:false,mast:[0.2,0.691,-0.42],tint:true},
  6:{model:'vuz-karamel',dz:0.05,seat:0.78,driver:-0.15,wheels:[0.71,0.62,0.71,-0.6],wheel:[1.06,0.31,0.8],brake:[0.32,0.5,-0.937],lamps:[0.62,-0.938,-0.937,-0.934,0.055],jet:[0.4,0.72,-0.95],pipes:false,mast:[0.34,0.802,-0.65],tint:false},
  7:{model:'vuz-pistacie',dz:0,seat:0.8,driver:-0.12,wheels:[0.74,0.6,0.71,-0.58],wheel:[1.08,0.34,0.8],brake:[0.3,0.55,-0.887],lamps:[0.7,-0.999,-0.978,-0.929,0.055],jet:[0.13,0.95,-1.06],pipes:false,mast:[0.34,0.833,-0.6],tint:false},
  8:{model:'vuz-boruvka',dz:-0.3,seat:0.78,driver:-0.03,wheels:[0.7,0.6,0.6,-0.62],wheel:[1.06,0.43,0.85],brake:[0.31,0.55,-0.856],lamps:[0.7,-0.96,-0.892,-0.796,0.15],jet:[0.16,0.86,-1],pipes:false,mast:[0.27,0.899,-0.6],tint:false},
  9:{model:'vuz-mata',dz:0.1,seat:0.61,driver:-0.2,wheels:[0.68,0.62,0.74,-0.55],wheel:[0.89,0.26,0.8],brake:[0.34,0.5,-0.916],lamps:[0.62,-0.969,-0.948,-0.906,0.055],jet:[0.42,0.7,-0.88],pipes:false,mast:[0.28,0.754,-0.5],tint:false},
  10:{model:'vuz-visne',dz:0.08,seat:0.57,driver:-0.14,wheels:[0.72,0.62,0.7,-0.58],wheel:[0.85,0.32,0.8],brake:[0.34,0.5,-0.952],lamps:[0.62,-0.832,-0.811,-0.958,0.055],jet:[0.29,0.58,-0.94],pipes:false,mast:[0.36,0.685,-0.52],tint:false},
};
