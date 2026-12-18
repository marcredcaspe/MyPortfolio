import type { Portfolio, Section } from "../schema/portfolio";
import type { HeroProps } from "../components/Hero";
import { AboutSection } from "./AboutSection";
import { CertificationsSection } from "./CertificationsSection";
import { ContactSection } from "./ContactSection";
import { CustomSection } from "./CustomSection";
import { ProjectsSection } from "./ProjectsSection";
import { SkillsSection } from "./SkillsSection";
import { EducationSection, ExperienceSection, SeminarsSection } from "./TimelineSections";

export function SectionRenderer({
  section,
  index,
  data,
  hero,
  first,
}: {
  section: Section;
  index: number;
  data: Portfolio;
  hero: HeroProps;
  first: boolean;
}) {
  switch (section.type) {
    case "about":
      return <AboutSection section={section} data={data} hero={hero} first={first} />;
    case "contact":
      return <ContactSection section={section} index={index} data={data} />;
    case "skills":
      return <SkillsSection section={section} index={index} effects={data.site.effects} />;
    case "projects":
      return <ProjectsSection section={section} index={index} />;
    case "experience":
      return <ExperienceSection section={section} index={index} />;
    case "education":
      return <EducationSection section={section} index={index} />;
    case "seminars":
      return <SeminarsSection section={section} index={index} />;
    case "certifications":
      return <CertificationsSection section={section} index={index} />;
    case "custom":
      return <CustomSection section={section} index={index} />;
  }
}
