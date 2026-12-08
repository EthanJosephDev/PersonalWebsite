import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import LoadingScreen from "@/components/LoadingScreen";
import Hero from "@/components/Hero";
import WorkExperience from "@/components/WorkExperience";
import SelectedWorks from "@/components/SelectedWorks";
import Journal from "@/components/Journal";

import Starfield from "@/components/Starfield";
import Contact from "@/components/Contact";

const Index = () => {
  const [isLoading, setIsLoading] = useState(false);

  return (
    <>
      <AnimatePresence mode="wait">
        {isLoading && (
          <LoadingScreen onComplete={() => setIsLoading(false)} />
        )}
      </AnimatePresence>

      <motion.div
        className="relative isolate bg-bg"
        initial={{ opacity: 0 }}
        animate={{ opacity: isLoading ? 0 : 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      >
        <Starfield />
        <Hero />
        <WorkExperience />
        <SelectedWorks />
        <Journal />

        <Contact />
      </motion.div>
    </>
  );
};

export default Index;
