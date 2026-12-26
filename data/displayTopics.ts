export const DISPLAY_TOPICS: {title:string;links:[string,string,string][]}[] = [
  {
    "title": "Screen defects and uniformity",
    "links": [
      [
        "/",
        "Dead pixel test",
        "Compare isolated spots on solid colors"
      ],
      [
        "/dead-pixel-line-test",
        "Screen line test",
        "Investigate an entire line"
      ],
      [
        "/image-retention-test",
        "Image retention test",
        "Compare persistent outlines"
      ],
      [
        "/tests/uniformity",
        "Screen uniformity test",
        "Compare patches, corners and viewing angle"
      ],
      [
        "/oled-screen-test",
        "OLED screen test",
        "Guided low-gray and dark-mode checks"
      ]
    ]
  },
  {
    "title": "Display settings and visual references",
    "links": [
      [
        "/monitor-color-calibration",
        "Monitor color calibration",
        "Six visual comparisons before and after adjustments"
      ],
      [
        "/screen-contrast-test",
        "Screen contrast test",
        "Inspect grayscale detail"
      ],
      [
        "/tests/gamma",
        "Gamma test",
        "Compare reference gamma"
      ],
      [
        "/tests/color-gradient",
        "Color banding test",
        "Inspect tonal transitions"
      ],
      [
        "/hdr-test",
        "HDR test",
        "Inspect browser capability and encoded PQ references"
      ]
    ]
  },
  {
    "title": "Motion and timing",
    "links": [
      [
        "/tests/refresh-rate",
        "Refresh rate and frame skipping",
        "Compare browser cadence and configured refresh"
      ],
      [
        "/tests/response-time",
        "Monitor ghosting test",
        "Compare moving references"
      ],
      [
        "/tools/input-lag",
        "Input lag test",
        "Browser input timing, not hardware latency"
      ],
      [
        "/tests/local-dimming",
        "Local dimming test",
        "Observe halos near bright shapes"
      ],
      [
        "/bluetooth-delay-test",
        "Bluetooth delay test",
        "Estimate wireless audio lag with beat alignment"
      ],
      [
        "/hear-myself",
        "Hear myself & mic test",
        "Local mic monitor, level meter and playback"
      ],
      [
        "/used-device-check",
        "Used device inspection",
        "Multi-step phone, laptop and monitor checklist"
      ]
    ]
  }
];
export const TOPIC_GUIDES:Record<string,string[]>={"/blog/dead-pixel-vs-stuck-pixel-ultimate-guide":["/","/dead-pixel-line-test","/dead-pixel-fixer"],"/blog/ips-glow-vs-backlight-bleed-guide":["/tests/uniformity","/tests/local-dimming","/oled-screen-test"],"/blog/monitor-calibration-guide-no-hardware":["/monitor-color-calibration","/screen-contrast-test","/tests/gamma","/hdr-test"]};
export function relatedDisplayTests(path:string){const group=DISPLAY_TOPICS.find(g=>g.links.some(link=>link[0]===path));const targets=TOPIC_GUIDES[path]||group?.links.map(link=>link[0])||[];return DISPLAY_TOPICS.flatMap(g=>g.links).filter(link=>link[0]!==path&&targets.includes(link[0]));}
