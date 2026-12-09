// Product records and the specification sheet.
// Type your approved values into the specs. A row with an empty value does not show on the site.

/** short = the value for the large numbers in the story, when the full value is long. */
export type Spec = { label: string; value: string; short?: string };

export type Feature = {
  title: string;
  text: string;
  /** Marker position on the wireframe drawing, in percent. */
  x?: number;
  y?: number;
  /** A 3D label point in mm (x forward, y left, z up), for the turntable. */
  at?: [number, number, number] | [number, number, number][];
  /** A photo for a product without a CAD drawing. */
  image?: string;
};

/** One crucial feature or one mode. The scroll story shows them one after the other. */
export type Point = {
  title: string;
  text: string;
  /** For example "Flight tested". Add it only when it is true. */
  status?: string;
  /** A picture for the mode, in /public. */
  image?: string;
  /** The title of the part on the drawing that this point shows with a marker and a label. */
  part?: string;
  /** Illustrative boxes (mm, vehicle frame) that the story draws on the platform for this step. */
  add?: { min: [number, number, number]; max: [number, number, number] }[];
  /** The frame of a layout sequence that this step shows. */
  frame?: number;
};

export type Product = {
  slug: string;
  name: string;
  type: string;
  summary: string;
  /** Small view for tiles when there is no photo. */
  image: string;
  heading: string;
  intro: string;
  /** The parts on the drawing. */
  features: Feature[];
  /** The crucial features. They show first in the scroll story. */
  strengths: Point[];
  /** The sensor modes or load layouts. They show after the features. */
  modes: Point[];
  /** Aspect ratio of the three-quarter wireframe, if the product has one. */
  drawing?: string;
  /** A coloured drawing for a dark panel, in place of the ink wireframe. */
  art?: string;
  specs: Spec[];
  /** Title above the table, when the values are for one version only, for example "7 inch". */
  specTitle?: string;
  /** A note below the table. */
  specNote?: string;
};

/** Features that all platforms have. Add one only when it is true for all five. */
export const shared: Point[] = [
  { title: 'FlightCloud', text: 'Each platform connects to the FlightCloud command software.' },
  { title: 'Physical AI', text: 'Each platform runs the Vortex models on board.' },
  { title: 'Made in India', text: 'We design and integrate each platform in India.' },
];

/** The four large numbers on a product page. */
export const keyNumbers = ['Endurance', 'Link range', 'Service ceiling', 'Payload capacity'];

const TRL = 'Technology readiness level';
const multirotorRows = [
  'Endurance',
  'Payload capacity',
  'Link range',
  'Max take-off weight',
  'Service ceiling',
  'Operating temperature',
  'Ingress protection',
  TRL,
];

const rows = (labels: string[], values: Record<string, string> = {}, shorts: Record<string, string> = {}): Spec[] =>
  labels.map((label) => ({ label, value: values[label] ?? '', short: shorts[label] }));

const rangerRows = ['Endurance', 'Payload capacity', 'Payload options', 'Link range', 'Max take-off weight', 'Service ceiling', 'Operating temperature', 'Ingress protection', TRL];

export const products: Product[] = [
  {
    slug: 'ranger',
    name: 'Ranger',
    type: 'Survey and mapping platform',
    summary: 'Survey and mapping with folding arms, two GNSS receivers and a gimbal camera.',
    image: '/media/cad/ranger.webp',
    heading: 'Built to survey.',
    intro: 'A folding airframe for mapping and inspection work.',
    drawing: '3000 / 2295',
    features: [
      { title: 'Two GNSS receivers', text: 'Two receivers on short masts give the platform its position data.', x: 57.5, y: 22, at: [0, 0, 126.6] },
      { title: 'Closed canopy', text: 'The canopy covers and protects the electronics.', x: 45, y: 27, at: [-27.8, 0, 88] },
      { title: 'Folding arms', text: 'The arms fold down, so that the platform takes less space in transport.', x: 15, y: 35.5, at: [[72.7, -77.7, 18], [72.7, 77.7, 18], [-72.7, 77.7, 18], [-72.7, -77.7, 18]] },
      { title: 'Gimbal camera', text: 'A gimbal below the body keeps the camera steady.', x: 59, y: 60, at: [162.7, 0, -86] },
      { title: 'Compute module', text: 'The onboard compute module sits in the main body, under the canopy.', at: [-3, 0, 88] },
      { title: 'Lidar mount', text: 'The lidar sits on the front of the body.', at: [129.4, 0, 68.8] },
    ],
    strengths: [
      { title: 'Stabilised camera', text: 'A gimbal below the body holds the camera steady and keeps it on the ground.', part: 'Gimbal camera' },
      { title: 'Onboard AI computer', text: 'The onboard compute module sits in the main body, under the canopy. It processes images and detections in flight.', part: 'Compute module' },
      { title: 'Folding arms', text: 'Hinges join the arms to the body. They are the foldable mounts, so that one person packs and sets up the platform fast.', part: 'Folding arms' },
      { title: 'Dual GNSS', text: 'Two receivers give an accurate position and heading for mapping work.', part: 'Two GNSS receivers' },
      { title: 'Autonomous mapping', text: 'The platform plans and flies survey grids by itself.', part: 'Closed canopy' },
    ],
    modes: [
      { title: 'EO/IR camera', text: 'A day (EO) and thermal (IR) camera for inspection and survey work.', part: 'Gimbal camera' },
      { title: 'Multispectral camera', text: 'Bands beyond visible light for crop, vegetation and land analysis.', part: 'Gimbal camera' },
      { title: 'Lidar', text: 'A laser scanner for 3D terrain and structure models. The platform carries two payloads at one time.', part: 'Lidar mount' },
    ],
    // CAD reference for Ranger V1 (do not publish before approval): 757 mm motor diagonal, 18 in props,
    // 610 x 620 x 447 mm without props. The platform is not weighed: do not publish a mass.
    specs: rows(
      rangerRows,
      {
        Endurance: '50 min with no payload · 30 min with a 4 kg payload',
        'Payload capacity': '4 kg',
        'Payload options': 'Multispectral camera, EO/IR camera, lidar (two payloads at one time)',
        'Link range': '10 km line of sight',
        'Max take-off weight': '12 kg',
        'Service ceiling': '3000 m AMSL',
        'Operating temperature': '-20 to 60 °C',
        'Ingress protection': 'IP45',
        [TRL]: 'TRL 6',
      },
      { Endurance: '50 min', 'Payload capacity': '4 kg', 'Link range': '10 km', 'Service ceiling': '3000 m' },
    ),
  },
  {
    slug: 'sentinel',
    name: 'Sentinel',
    type: 'Surveillance and ISR platform · Military and civil',
    summary: 'Surveillance and reconnaissance with a stabilised camera and onboard computing.',
    image: '/media/cad/sentinel.webp',
    heading: 'Built to watch.',
    intro: 'A stable platform that holds its position and keeps the camera on the scene.',
    drawing: '3000 / 1834',
    features: [
      { title: 'Stabilised camera', text: 'A gimbal below the nose keeps the picture steady while the platform moves.', x: 60, y: 67, at: [194, 0, -65] },
      { title: 'Raised GNSS antenna', text: 'A separate mount holds the position antenna above the body and away from interference.', x: 53, y: 32, at: [-39.4, 92, 96] },
      { title: 'Closed computer bay', text: 'The canopy holds the flight computer and the companion computer, with air vents for cooling.', x: 51, y: 46, at: [17.2, 0, 71] },
      { title: 'Nose compute module', text: 'The nose module holds the onboard compute module.', at: [211.3, 0, 30.5] },
      { title: 'High-altitude propellers', text: 'High-pitch propellers rated for high altitude.', at: [[328.6, -328.6, 60.2], [328.6, 328.6, 60.2], [-328.6, 328.6, 60.2], [-328.6, -328.6, 60.2]] },
      { title: 'Signal relay mount', text: 'A separate relay module is fixed on the top of the platform.', at: [17.9, 0, 111] },
      { title: 'Open truss landing gear', text: 'Light legs with open sections keep the camera clear of the ground.', x: 28, y: 55, at: [207.3, -185.4, -71.1] },
    ],
    strengths: [
      { title: 'EO and thermal camera', text: 'One stabilised camera gives a day (EO) picture and a thermal (IR) picture.', part: 'Stabilised camera' },
      { title: 'Onboard compute in the nose', text: 'The nose module holds the onboard compute module. The platform finds and follows objects in the video, also without a ground link.', part: 'Nose compute module' },
      { title: 'High-altitude propellers', text: 'The propellers are high-pitch propellers. They are rated for high altitude, up to a service ceiling of 5000 m AMSL.', part: 'High-altitude propellers' },
      { title: 'Man-portable', text: 'A small team carries and launches the platform without a vehicle.' },
    ],
    modes: [
      { title: 'Day camera (EO)', text: 'Daylight surveillance with optical zoom.', part: 'Stabilised camera' },
      { title: 'Thermal and night (IR)', text: 'Surveillance in the dark and through light haze.', part: 'Stabilised camera' },
      { title: 'Signal relay', text: 'A separate module on the top of the platform, as on Stryker, holds a radio repeater and extends the link.', status: 'Concept design', part: 'Signal relay mount', add: [{ min: [-25, -42, 71], max: [60, 42, 111] }, { min: [13.9, -4, 111], max: [21.9, 4, 221] }] },
    ],
    // CAD reference (do not publish before approval): 929 mm motor diagonal, 22 in props,
    // 749 x 749 x 281 mm without props. The platform is not weighed: do not publish a mass.
    specs: rows(
      multirotorRows,
      {
        Endurance: '90 min with no payload · 50 min with a 2 kg payload',
        'Payload capacity': '2 kg',
        'Link range': '30 km line of sight',
        'Max take-off weight': '10 kg',
        'Service ceiling': '5000 m AMSL',
        'Operating temperature': '-20 to 80 °C',
        'Ingress protection': 'IP55',
        [TRL]: 'TRL 6',
      },
      { Endurance: '90 min', 'Payload capacity': '2 kg', 'Link range': '30 km', 'Service ceiling': '5000 m' },
    ),
  },
  {
    slug: 'stryker',
    name: 'Stryker',
    type: 'FPV platform · Military and defence',
    summary: 'A compact first-person-view platform in 7, 10 and 15 inch sizes.',
    image: '/media/cad/stryker.webp',
    heading: 'Built to be changed.',
    intro: 'The drawings show the 7 inch platform.',
    drawing: '3000 / 2020',
    specTitle: '7 inch',
    specNote: 'The values are for the 7 inch Stryker. The 10 inch and 15 inch Strykers are custom made.',
    features: [
      { title: 'Movable battery', text: 'The battery pack goes on the top or on the bottom of the body.', x: 50.5, y: 35 },
      { title: 'Nose camera', text: 'The camera at the nose gives the pilot a first-person view.', x: 44, y: 58 },
      { title: 'Rear antennas', text: 'Antennas at the rear carry the control and video links.', x: 85, y: 50 },
      { title: 'Landing legs', text: 'Four thin legs keep the body clear of the ground.', x: 20, y: 61 },
    ],
    strengths: [
      { title: '7, 10 and 15 inch', text: 'One design in three sizes. Select the size for the range and the load.' },
      { title: 'Modular layouts', text: 'The battery and the modules change position to fit the task.', part: 'Movable battery' },
      { title: 'HD digital video', text: 'A high-definition view with low delay for the pilot.', part: 'Nose camera' },
      { title: 'Swarm native', text: 'A Stryker flies as one of a group. A group can have up to 20 more platforms.', part: 'Rear antennas', status: 'Flight tested' },
      { title: 'Mission without satellites', text: 'The platform completes its mission and returns to home when satellite navigation is denied.', status: 'Flight tested' },
    ],
    modes: [
      { title: 'Standard', text: 'The battery is on top of the body.', image: '/media/cad/stryker-ink.webp', frame: 0 },
      { title: 'Battery below', text: 'The battery slides out of its sled and moves below the body. The top is clear.', image: '/media/cad/stryker-cfg-b-ink.webp', frame: 8 },
      { title: 'Signal repeater', text: 'The battery is below. A repeater module on top extends the radio link.', status: 'Concept design', image: '/media/cad/stryker-cfg-c-ink.webp', frame: 12 },
    ],
    // CAD reference for the 7 inch size (do not publish before approval): 294 mm motor diagonal,
    // 266 x 314 x 156 mm without props. The mass is not available.
    specs: rows(
      multirotorRows,
      {
        Endurance: '30 min with no payload · 15 min with a 1.5 kg payload',
        'Payload capacity': '1.5 kg',
        'Link range': '10 km line of sight',
        'Max take-off weight': '4 kg',
        'Service ceiling': '4000 m AMSL',
        'Operating temperature': '-20 to 80 °C',
        'Ingress protection': 'IP45',
        [TRL]: 'TRL 4',
      },
      { Endurance: '30 min', 'Payload capacity': '1.5 kg', 'Link range': '10 km', 'Service ceiling': '4000 m' },
    ),
  },
  {
    slug: 'shockwave',
    name: 'Shockwave',
    type: 'VTOL fixed-wing platform · Defence surveillance',
    summary: 'Vertical take-off and wing-borne cruise for long distance surveillance and monitoring.',
    image: '/media/cad/shockwave.webp',
    heading: 'Built for distance.',
    intro: 'No runway is necessary. The platform lifts like a multirotor and cruises on its wing.',
    drawing: '3000 / 1257',
    features: [
      { title: 'Long straight wing', text: 'The wing carries the platform in level flight, which uses less power than hover.', x: 15, y: 85 },
      { title: 'Four lift rotors', text: 'Rotors on two booms lift and land the platform vertically.', x: 73, y: 58 },
      { title: 'Rear propeller', text: 'A pusher propeller drives the cruise and keeps the nose clear for sensors.', x: 33, y: 34 },
      { title: 'V-shaped tail', text: 'Two tail surfaces control the pitch and the direction.', x: 42, y: 22 },
    ],
    strengths: [
      { title: 'No runway', text: 'The platform takes off and lands vertically from a small area.', part: 'Four lift rotors' },
      { title: 'Long endurance', text: 'The wing carries the platform in cruise, which gives long flights.', part: 'Long straight wing' },
      { title: 'Autonomous patrol', text: 'The platform flies planned routes and repeats them.' },
      { title: 'Quick assembly', text: 'The wings and the tail attach in the field without tools.', part: 'Long straight wing' },
    ],
    modes: [
      { title: 'Day camera (EO)', text: 'Daylight surveillance over long distances.' },
      { title: 'Thermal and night (IR)', text: 'Surveillance at night and heat detection.' },
    ],
    // CAD reference (do not publish before approval): 2200 mm wingspan, 1061 mm length, 361 mm height,
    // 4 x 16 in lift props. 8.5 kg is a design value, not a weighed mass: do not publish it.
    specs: rows(
      ['Endurance', 'Cruise speed', 'Payload capacity', 'Wingspan', 'Max take-off weight', 'Link range', 'Service ceiling', 'Operating temperature', 'Ingress protection', TRL],
      {
        Endurance: '120 min',
        'Payload capacity': 'EO/IR cameras',
        'Max take-off weight': '6 kg',
        'Link range': '35 km',
        'Service ceiling': '4000 m AMSL',
        'Operating temperature': '-20 to 50 °C',
        'Ingress protection': 'IP45',
        'Cruise speed': '40 to 55 km/h (11 to 15 m/s)',
        Wingspan: '2224 mm (2.22 m)',
        [TRL]: 'TRL 4',
      },
      { Endurance: '120 min', 'Payload capacity': 'EO/IR', 'Link range': '35 km', 'Service ceiling': '4000 m' },
    ),
  },
  {
    slug: 'atlas',
    name: 'Atlas',
    type: 'Logistics, delivery and supply drop platform',
    summary: 'Carries and delivers cargo, and drops supply loads where roads do not reach.',
    image: '/systems/atlas/atlas_solo_2.png',
    heading: 'Built to carry.',
    intro: 'Six rotors and a flat load plate for logistics and disaster relief.',
    drawing: '2576 / 1438',
    art: '/media/cad/atlas-color.webp',
    features: [
      { title: 'Six rotors', text: 'Six arms divide the load and give a stable hover.', x: 80, y: 40 },
      { title: 'Faceted dome', text: 'The dome covers and protects the flight electronics.', x: 49, y: 30 },
      { title: 'Load plate', text: 'A flat plate below the body takes cargo and equipment.', x: 55, y: 59 },
      { title: 'Tall landing gear', text: 'Long legs keep the load clear of rough ground.', x: 62, y: 78 },
    ],
    strengths: [
      { title: 'Heavy lift', text: 'A flat plate takes large cargo loads.', part: 'Load plate' },
      { title: 'Motor-out flight', text: 'Six motors keep the platform in control if one motor fails.', part: 'Six rotors' },
      { title: 'Autonomous delivery', text: 'The platform flies to a set point, delivers and returns by itself.', part: 'Faceted dome' },
      { title: 'Folding arms', text: 'The arms fold for compact transport and fast setup.' },
    ],
    modes: [
      { title: 'Cargo box', text: 'A closed box for logistics.', part: 'Load plate' },
      { title: 'Medical supplies', text: 'A box for medicine, blood and first aid.', part: 'Load plate' },
      { title: 'Sensor load', text: 'Cameras or survey equipment on the load plate.', part: 'Load plate' },
    ],
    specs: rows(
      multirotorRows,
      {
        Endurance: '30 to 40 min with no payload · 20 to 25 min with a 10 kg payload',
        'Payload capacity': '10 kg',
        'Link range': '10 km line of sight',
        'Max take-off weight': '25 kg',
        'Service ceiling': '2000 m AMSL',
        'Operating temperature': '-20 to 50 °C',
        'Ingress protection': 'IP55',
        [TRL]: 'TRL 6',
      },
      { Endurance: '30-40 min', 'Payload capacity': '10 kg', 'Link range': '10 km', 'Service ceiling': '2000 m' },
    ),
  },
];

export const product = (slug: string): Product | undefined => products.find((p) => p.slug === slug);
