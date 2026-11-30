import Navbar from "../../components/layout/Navbar";
import Footer from "../../components/layout/Footer";
import Hero from "../../components/landing/Hero";
import Portals from "../../components/landing/Portals";
import HowItWorks from "../../components/landing/HowItWorks";
import MeetTheCast from "../../components/landing/MeetTheCast";
import DesiFeatures from "../../components/landing/DesiFeatures";

export default function Landing() {
  return (
    <div className="min-h-screen">
      <Navbar />

      <main>
        <Hero />
        <MeetTheCast />
        <Portals />
        <HowItWorks />
        <DesiFeatures />
      </main>

      <Footer />
    </div>
  );
}
