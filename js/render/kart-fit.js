// Úchyty na modelech aut (assets/models/vuz-*.glb) v souřadnicích auta, předek +z. Změřeno na sítích modelů.
// dz posun korby, seat výška sedáku, driver poloha jezdce, wheels [x vpředu, z vpředu, x vzadu, z vzadu],
// brake brzdová světla [x, y, z], lamps kontrolky turba [y, z od středu ven], jet výfuky [x, y, z], tint = poleva má barvu jezdce
export const FIT={
  1:{model:'vuz-kobliha',dz:-0.05,seat:0.76,driver:-0.05,wheels:[0.74,0.56,0.7,-0.56],brake:[0.3,0.52,-0.783],lamps:[0.64,-0.857,-0.839,-0.818],jet:[0.16,0.8,-1.05],tint:true},
  2:{model:'vuz-rolada',dz:0,seat:0.83,driver:-0.1,wheels:[0.7,0.6,0.7,-0.6],brake:[0.32,0.55,-0.84],lamps:[0.7,-0.852,-0.852,-0.852],jet:[0.26,0.88,-1],tint:true},
  3:{model:'vuz-dortik',dz:-0.1,seat:0.87,driver:-0.08,wheels:[0.74,0.58,0.68,-0.52],brake:[0.32,0.5,-0.796],lamps:[0.62,-0.896,-0.877,-0.835],jet:[0.19,0.88,-1.1],tint:true},
  4:{model:'vuz-makronka',dz:-0.08,seat:0.91,driver:-0.06,wheels:[0.76,0.58,0.72,-0.56],brake:[0.3,0.55,-0.894],lamps:[0.7,-0.967,-0.949,-0.904],jet:[0.13,0.8,-1.08],tint:true},
  5:{model:'vuz-kornout',dz:0,seat:0.85,driver:-0.13,wheels:[0.72,0.62,0.62,-0.56],brake:[0.2,0.6,-0.617],lamps:[0.7,-0.557,-0.498,-0.389],jet:[0.1,0.38,-1.1],tint:true},
  6:{model:'vuz-karamel',dz:0.05,seat:0.78,driver:-0.15,wheels:[0.71,0.62,0.71,-0.6],brake:[0.32,0.5,-0.939],lamps:[0.62,-0.938,-0.937,-0.935],jet:[0.4,0.72,-0.95],tint:false},
  7:{model:'vuz-pistacie',dz:0,seat:0.8,driver:-0.12,wheels:[0.74,0.6,0.71,-0.58],brake:[0.3,0.55,-0.887],lamps:[0.7,-0.999,-0.978,-0.934],jet:[0.13,0.95,-1.06],tint:false},
  8:{model:'vuz-boruvka',dz:-0.3,seat:0.78,driver:-0.03,wheels:[0.73,0.6,0.6,-0.62],brake:[0.31,0.55,-0.856],lamps:[0.68,-1.404,-0.965,-0.894],jet:[0.16,0.86,-1],tint:false},
  9:{model:'vuz-mata',dz:0.1,seat:0.61,driver:-0.2,wheels:[0.68,0.62,0.74,-0.55],brake:[0.34,0.5,-0.916],lamps:[0.62,-0.972,-0.949,-0.906],jet:[0.42,0.7,-0.88],tint:false},
  10:{model:'vuz-visne',dz:0.08,seat:0.57,driver:-0.14,wheels:[0.72,0.62,0.7,-0.58],brake:[0.34,0.5,-0.952],lamps:[0.62,-0.832,-0.817,-0.961],jet:[0.29,0.58,-0.94],tint:false},
};
