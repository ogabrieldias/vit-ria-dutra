"use client";

import { useEffect, useState } from "react";

const sections = [
  { id: "buque", label: "O início" },
  { id: "versiculo", label: "Nossa base" },
  { id: "devocional", label: "Caminhada diária" },
  { id: "girassol", label: "Sua luz" },
  { id: "alianca", label: "O nosso sim" },
] as const;

export function SectionNavigation() {
  const [activeSection, setActiveSection] = useState<string>(sections[0].id);

  useEffect(() => {
    const elements = sections
      .map(({ id }) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

        if (visible) setActiveSection(visible.target.id);
      },
      { rootMargin: "-35% 0px -35% 0px", threshold: [0.15, 0.35, 0.6] },
    );

    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return (
    <nav className="section-navigation" aria-label="Navegação por capítulos">
      <ol>
        {sections.map(({ id, label }, index) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-label={`Capítulo ${index + 1}: ${label}`}
              aria-current={activeSection === id ? "location" : undefined}
              className="section-navigation__link"
            >
              <span className="section-navigation__dot" aria-hidden="true" />
              <span className="section-navigation__label">{label}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
