import Bottle360 from "./Bottle360";
import BottleStage from "./BottleStage";
import FeaturedBottle from "./FeaturedBottle";
import { cutoutFor } from "@/lib/catalog";

export default function BottleView({ image, alt, angles, priority }: { image: string; alt: string; angles: string[]; priority?: boolean }) {
  if (angles.length >= 4) return <Bottle360 frames={angles} alt={alt} />;
  const cut = cutoutFor(image);
  return cut ? <BottleStage cut={cut} alt={alt} /> : <FeaturedBottle image={image} alt={alt} priority={priority} />;
}
