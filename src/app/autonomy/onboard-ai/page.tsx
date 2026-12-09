import type { Metadata } from 'next';
import SoftwarePage from '@/components/site/SoftwarePage';

export const metadata: Metadata = {
  title: 'Physical AI · Onboard models',
  description: 'AI models that run on the platform and find and follow objects in the video, also without a network.',
};

export default function OnboardAiPage() {
  return (
    <SoftwarePage
      image="auto-ai"
      status="Onboard AI · In integration"
      title="Physical AI"
      summary="Models on the platform read the video and report what they find, also without a network."
      heading="Think on board."
      note="The onboard AI is in integration. Request the white paper for the current results."
      functions={[
        { title: 'Detection', text: 'Finds people and vehicles in the video, on the platform.' },
        { title: 'Tracking', text: 'Keeps the same object across frames when the view changes.' },
        { title: 'Navigation aid', text: 'Uses the camera to estimate movement when the satellite position is weak.' },
        { title: 'No network necessary', text: 'The models run on the onboard computer. A link is necessary only to see the results.' },
        { title: 'Search and rescue', text: 'Marks a possible person for the rescue team, who make the decision.' },
        { title: 'Survey', text: 'Counts and locates objects for inspection and mapping reports.' },
      ]}
      other={{ href: '/autonomy/flightcloud', label: 'FlightCloud' }}
    />
  );
}
