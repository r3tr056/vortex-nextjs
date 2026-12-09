import type { Metadata } from 'next';
import SoftwarePage from '@/components/site/SoftwarePage';

export const metadata: Metadata = {
  title: 'FlightCloud · Command software',
  description: 'FlightCloud plans missions, shows live telemetry and manages a fleet of platforms.',
};

export default function FlightCloudPage() {
  return (
    <SoftwarePage
      image="auto-flightcloud"
      status="Command and control · In development"
      title="FlightCloud"
      summary="Plan missions, see live telemetry and manage the fleet from one screen."
      heading="One screen."
      note="FlightCloud is in development. This list is the design scope."
      functions={[
        { title: 'Fleet view', text: 'Position, status and live video of each platform.' },
        { title: 'Mission planner', text: 'Waypoint routes and area coverage that follow the terrain.' },
        { title: 'Results', text: 'Detections from the onboard AI and survey outputs in one place.' },
        { title: 'Airspace permission', text: 'Digital Sky (NPNT) permission checks before flight, and a store of flight records.' },
        { title: 'Data location', text: 'Designed to keep mission data on servers in India.' },
        { title: 'Interface', text: 'A programming interface to connect map and asset software.' },
      ]}
      other={{ href: '/autonomy/onboard-ai', label: 'Physical AI' }}
    />
  );
}
