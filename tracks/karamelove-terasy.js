// Orloj – skok z horní lávky na nižší terasu.
export default {
  "id": "karamelove-terasy",
  "name": "Karamelový orloj",
  "laps": 3,
  "main": {
    "closed": true,
    "points": [
      {
        "p": [
          -165,
          5,
          120
        ],
        "w": 24,
        "surf": "cookie",
        "L": "curb",
        "R": "curb",
        "bank": 0
      },
      {
        "p": [
          -100,
          5,
          120
        ]
      },
      {
        "p": [
          -35,
          6,
          120
        ],
        "w": 22,
        "L": "none",
        "R": "none"
      },
      {
        "p": [
          12,
          7,
          149
        ]
      },
      {
        "p": [
          62,
          9,
          174
        ],
        "w": 24,
        "bank": -0.055
      },
      {
        "p": [
          110,
          11,
          159
        ]
      },
      {
        "p": [
          151,
          14,
          121
        ],
        "bank": 0
      },
      {
        "p": [
          170,
          17,
          75
        ],
        "w": 22,
        "surf": "cookie",
        "L": "wall",
        "R": "wall"
      },
      {
        "p": [
          185,
          22,
          18
        ]
      },
      {
        "p": [
          183,
          27,
          -38
        ],
        "w": 20,
        "bank": -0.055
      },
      {
        "p": [
          170,
          30,
          -75
        ],
        "L": "none",
        "R": "none",
        "bank": 0
      },
      {
        "p": [
          175,
          32,
          -130
        ],
        "w": 21,
        "L": "wall",
        "R": "wall"
      },
      {
        "p": [
          140,
          35,
          -175
        ],
        "bank": -0.07
      },
      {
        "p": [
          85,
          36,
          -190
        ],
        "w": 24,
        "bank": 0
      },
      {
        "p": [
          40,
          35,
          -175
        ]
      },
      {
        "p": [
          0,
          32,
          -145
        ],
        "w": 20,
        "bank": -0.05
      },
      {
        "p": [
          -15,
          30,
          -110
        ],
        "L": "none",
        "R": "none",
        "bank": 0
      },
      {
        "p": [
          5,
          29,
          -55
        ],
        "w": 24,
        "L": "none",
        "R": "none",
        "bank": 0
      },
      {
        "p": [
          36,
          27,
          -4
        ],
        "w": 26,
        "bank": -0.055
      },
      {
        "p": [
          54,
          26,
          44
        ],
        "w": 26,
        "bridge": true,
        "drop": true,
        "L": "wall",
        "R": "wall",
        "bank": 0
      },
      {
        "p": [
          57,
          24,
          97
        ],
        "w": 26,
        "bridge": true,
        "drop": true
      },
      {
        "p": [
          27,
          22,
          131
        ],
        "w": 24,
        "bank": -0.07,
        "bridge": true
      },
      {
        "p": [
          -18,
          20,
          112
        ],
        "w": 22,
        "bank": -0.07,
        "bridge": true
      },
      {
        "p": [
          -57,
          17,
          65
        ],
        "w": 24,
        "bridge": false,
        "drop": false,
        "L": "none",
        "R": "none",
        "bank": 0
      },
      {
        "p": [
          -95,
          15,
          12
        ],
        "w": 24,
        "surf": "cookie"
      },
      {
        "p": [
          -140,
          14,
          -10
        ],
        "bank": 0
      },
      {
        "p": [
          -160,
          12,
          -55
        ],
        "surf": "cookie",
        "bank": -0.055
      },
      {
        "p": [
          -200,
          9,
          -115
        ],
        "w": 22,
        "L": "wall",
        "R": "wall",
        "bank": 0
      },
      {
        "p": [
          -235,
          7,
          -80
        ],
        "w": 24,
        "bank": -0.05
      },
      {
        "p": [
          -245,
          5,
          -25
        ],
        "bank": 0,
        "L": "none",
        "R": "none"
      },
      {
        "p": [
          -235,
          4,
          50
        ],
        "w": 24
      },
      {
        "p": [
          -210,
          5,
          100
        ],
        "L": "curb",
        "R": "curb"
      }
    ]
  },
  "branches": [
    {
      "id": "hraz",
      "ai": [
        0.15,
        0.62
      ],
      "points": [
        {
          "p": [
            -35,
            6,
            120
          ],
          "w": 9,
          "surf": "cookie",
          "L": "none",
          "R": "none"
        },
        {
          "p": [
            0,
            7,
            111
          ]
        },
        {
          "p": [
            39,
            8,
            95
          ],
          "bridge": true,
          "drop": true,
          "surf": "cookie",
          "w": 10
        },
        {
          "p": [
            80,
            10,
            92
          ]
        },
        {
          "p": [
            119,
            12,
            105
          ],
          "bridge": false,
          "drop": false,
          "surf": "cookie",
          "w": 12
        },
        {
          "p": [
            151,
            14,
            121
          ],
          "w": 12
        }
      ]
    },
    {
      "id": "stola",
      "ai": [
        0.35,
        0.78
      ],
      "points": [
        {
          "p": [
            170,
            30,
            -75
          ],
          "w": 12,
          "surf": "cookie",
          "L": "none",
          "R": "none"
        },
        {
          "p": [
            135,
            31,
            -87
          ]
        },
        {
          "p": [
            100,
            33,
            -98
          ],
          "L": "wall",
          "R": "wall",
          "deco": "tunnel",
          "w": 11
        },
        {
          "p": [
            64,
            34,
            -108
          ]
        },
        {
          "p": [
            25,
            32,
            -112
          ],
          "deco": "",
          "L": "none",
          "R": "none"
        },
        {
          "p": [
            -15,
            30,
            -110
          ],
          "w": 12
        }
      ]
    },
    {
      "id": "sesup",
      "ai": [
        0.05,
        0.48
      ],
      "points": [
        {
          "p": [
            57,
            24,
            97
          ],
          "w": 12,
          "surf": "cookie",
          "L": "none",
          "R": "none",
          "bridge": true,
          "drop": true
        },
        {
          "p": [
            15,
            23,
            75
          ],
          "w": 18,
          "surf": "cookie",
          "bank": 0,
          "bridge": true
        },
        {
          "p": [
            -3,
            22.9,
            65
          ],
          "w": 18,
          "bank": 0,
          "gap": true
        },
        {
          "p": [
            -17,
            19.5,
            58
          ],
          "w": 22,
          "gap": false,
          "bridge": true,
          "bank": 0
        },
        {
          "p": [
            -42,
            19,
            45
          ],
          "w": 22,
          "surf": "ice",
          "bank": 0.13,
          "bridge": false,
          "drop": true
        },
        {
          "p": [
            -96,
            15,
            4
          ],
          "w": 16,
          "surf": "cream",
          "drop": false,
          "bank": 0.08
        },
        {
          "p": [
            -140,
            14,
            -10
          ],
          "w": 12,
          "surf": "cookie",
          "bank": 0
        }
      ]
    }
  ],
  "terrain": {
    "size": 640,
    "res": 160,
    "seed": 42,
    "amp": 1.6,
    "scale": 57,
    "base": 4,
    "lake": 0,
    "margin": 12,
    "surf": "crumbs",
    "hills": [
      {
        "x": 105,
        "z": -137,
        "r": 95,
        "h": 31
      },
      {
        "x": 185,
        "z": -30,
        "r": 70,
        "h": 21
      },
      {
        "x": 20,
        "z": -100,
        "r": 65,
        "h": 18
      },
      {
        "x": -90,
        "z": -76,
        "r": 70,
        "h": 19
      },
      {
        "x": -160,
        "z": -120,
        "r": 57,
        "h": 10
      },
      {
        "x": 100,
        "z": 170,
        "r": 65,
        "h": 10
      },
      {
        "x": -100,
        "z": 155,
        "r": 55,
        "h": 4
      },
      {
        "x": 65,
        "z": 67,
        "r": 42,
        "h": -16
      },
      {
        "x": 32,
        "z": 100,
        "r": 29,
        "h": -12
      },
      {
        "x": 100,
        "z": 98,
        "r": 28,
        "h": -13
      },
      {
        "x": 50,
        "z": 21,
        "r": 48,
        "h": -11
      },
      {
        "x": -15,
        "z": 20,
        "r": 35,
        "h": -9
      },
      {
        "x": -280,
        "z": 220,
        "r": 65,
        "h": 18
      },
      {
        "x": 245,
        "z": 230,
        "r": 75,
        "h": 24
      },
      {
        "x": 250,
        "z": -230,
        "r": 70,
        "h": 27
      },
      {
        "x": -260,
        "z": -240,
        "r": 65,
        "h": 18
      },
      {
        "x": -10,
        "z": -280,
        "r": 70,
        "h": 20
      }
    ],
    "terraces": [
      {
        "x": 100,
        "z": -145,
        "rx": 160,
        "rz": 120,
        "step": 6,
        "strength": 1
      },
      {
        "x": -112,
        "z": -84,
        "rx": 110,
        "rz": 90,
        "step": 5,
        "strength": 0.9
      },
      {
        "x": 185,
        "z": 13,
        "rx": 75,
        "rz": 122,
        "step": 5,
        "strength": 0.88
      }
    ]
  },
  "forests": [
    {
      "x": -90,
      "z": 165,
      "r": 26,
      "n": 25,
      "seed": 41
    },
    {
      "x": 145,
      "z": 215,
      "r": 28,
      "n": 23,
      "seed": 42
    },
    {
      "x": 240,
      "z": 0,
      "r": 23,
      "n": 20,
      "seed": 43
    },
    {
      "x": -245,
      "z": 135,
      "r": 25,
      "n": 20,
      "seed": 44
    },
    {
      "x": -210,
      "z": -170,
      "r": 25,
      "n": 20,
      "seed": 45
    },
    {
      "x": 10,
      "z": -220,
      "r": 28,
      "n": 25,
      "seed": 46
    }
  ],
  "objects": [
    {
      "t": "boost",
      "s": 73,
      "d": -4,
      "w": 4,
      "len": 9
    },
    {
      "t": "boost",
      "s": 439,
      "d": 3,
      "w": 4,
      "len": 9
    },
    {
      "t": "boost",
      "s": 747,
      "d": -5,
      "w": 4,
      "len": 8
    },
    {
      "t": "boost",
      "s": 1679,
      "d": 4,
      "w": 4,
      "len": 8
    },
    {
      "t": "items",
      "s": 202
    },
    {
      "t": "items",
      "s": 473
    },
    {
      "t": "items",
      "s": 701
    },
    {
      "t": "items",
      "s": 1619
    },
    {
      "t": "fish",
      "s": 55,
      "d": 0,
      "n": 4
    },
    {
      "t": "fish",
      "s": 188,
      "d": -4,
      "n": 4
    },
    {
      "t": "fish",
      "s": 277,
      "d": 5,
      "n": 4
    },
    {
      "t": "fish",
      "s": 413,
      "d": 3,
      "n": 4
    },
    {
      "t": "fish",
      "s": 667,
      "d": -4,
      "n": 4
    },
    {
      "t": "fish",
      "s": 753,
      "d": 3,
      "n": 4
    },
    {
      "t": "fish",
      "s": 1568,
      "d": 0,
      "n": 4
    },
    {
      "t": "fish",
      "s": 1686,
      "d": 2,
      "n": 4
    },
    {
      "t": "donut",
      "s": 227,
      "d": -7,
      "d1": 7,
      "period": 7,
      "phase": 0.15
    },
    {
      "t": "walker",
      "s": 258,
      "d": 7,
      "d1": -7,
      "period": 11,
      "n": 3,
      "form": "line",
      "gap": 3,
      "dphase": 0.12
    },
    {
      "t": "jelly",
      "s": 447,
      "d": -5
    },
    {
      "t": "jelly",
      "s": 463,
      "d": 5
    },
    {
      "t": "mallow",
      "s": 1603,
      "d": -4,
      "n": 6,
      "form": "tri",
      "gap": 1.6
    },
    {
      "t": "walker",
      "s": 1661,
      "d": -7,
      "d1": 7,
      "period": 10,
      "phase": 0.2
    },
    {
      "t": "items",
      "s": 1287
    },
    {
      "t": "gumball",
      "s": 1302,
      "d": 4
    },
    {
      "t": "gumball",
      "s": 1324,
      "d": -4
    },
    {
      "t": "boost",
      "s": 1337,
      "d": 4,
      "w": 4,
      "len": 7
    },
    {
      "t": "ramp",
      "rib": "sesup",
      "s": 60.02557899881428,
      "w": 18,
      "len": 8,
      "h": 1.55,
      "glide": true
    }
  ],
  "orloj": {
    "period": 24,
    "zones": [
      {
        "id": "stavidlo",
        "rib": "hraz",
        "from": 48,
        "to": 128,
        "kind": "sluice",
        "phase": 0
      },
      {
        "id": "pas",
        "rib": "stola",
        "from": 42,
        "to": 150,
        "kind": "belt",
        "phase": 8
      },
      {
        "id": "lis",
        "rib": "main",
        "from": 708,
        "to": 746,
        "kind": "press",
        "phase": 4
      },
      {
        "id": "tocna",
        "rib": "main",
        "from": 1024,
        "to": 1044,
        "kind": "rotor",
        "phase": 2
      }
    ]
  }
};
