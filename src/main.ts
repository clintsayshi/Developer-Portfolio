import './index.css';

interface Project {
  title: string;
  image: string;
  tags: string[];
  link: string;
  description: string;
}

function parseProjectsMarkdown(md: string): Project[] {
  const projects: Project[] = [];
  const sections = md.split('---').map(s => s.trim()).filter(Boolean);
  
  for (const section of sections) {
    const titleMatch = section.match(/##\s+(.*)/);
    const imageMatch = section.match(/\*\*Image:\*\*\s+(.*)/);
    const tagsMatch = section.match(/\*\*Tags:\*\*\s+(.*)/);
    const linkMatch = section.match(/\*\*Link:\*\*\s+(.*)/);
    
    // Description is everything after the link line
    const descParts = section.split(/\*\*Link:\*\*[^\n]*\n+/);
    const description = descParts.length > 1 ? descParts[1].trim() : '';

    if (titleMatch) {
      projects.push({
        title: titleMatch[1].trim(),
        image: imageMatch ? imageMatch[1].trim() : '',
        tags: tagsMatch ? tagsMatch[1].split(',').map(t => t.trim()) : [],
        link: linkMatch ? linkMatch[1].trim() : '#',
        description: description
      });
    }
  }
  return projects;
}

function createProjectCard(project: Project): string {
  const id = project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const tagsHtml = project.tags.map(tag => 
    `<span class="px-3 py-1 text-xs font-medium rounded-full bg-neutral-800/80 text-neutral-300 border border-neutral-700/50">${tag}</span>`
  ).join('');

  return `
    <div class="project-wrapper transition-all duration-700 ease-out opacity-0 scale-95 translate-y-8">
      <a href="${project.link}" id="project-${id}" class="group relative flex flex-col md:flex-row gap-6 p-6 rounded-2xl bg-neutral-900/50 border border-neutral-800/50 hover:bg-neutral-800/50 hover:border-neutral-700/50 transition-colors duration-300 overflow-hidden">
        <div class="absolute inset-0 bg-gradient-to-br from-cyan-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
        
        <div class="relative w-full md:w-48 h-48 md:h-auto shrink-0 overflow-hidden rounded-xl bg-neutral-800">
          <div class="absolute inset-0 bg-neutral-800 mix-blend-overlay z-10 group-hover:opacity-0 transition-opacity duration-500"></div>
          <img src="${project.image}" alt="${project.title}" class="w-full h-full object-cover grayscale opacity-70 group-hover:grayscale-0 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700 ease-in-out">
        </div>

        <div class="flex flex-col justify-center relative z-10">
          <h3 class="text-xl font-bold text-white mb-2 group-hover:text-cyan-400 transition-colors duration-300">
            ${project.title}
          </h3>
          <p class="text-neutral-400 mb-6 leading-relaxed">
            ${project.description}
          </p>
          
          <div class="flex flex-wrap gap-2 mt-auto">
            ${tagsHtml}
          </div>
        </div>
      </a>
    </div>
  `;
}

document.addEventListener("DOMContentLoaded", () => {
  // Elements
  const headerContent = document.getElementById("header-content");
  const portfolioContainer = document.getElementById("projects-container");
  
  const header = document.getElementById("portfolio-header");

  // Initial animations
  if (headerContent) {
    setTimeout(() => {
      headerContent.classList.remove("opacity-0", "translate-y-5");
      headerContent.classList.add("opacity-100", "translate-y-0");
    }, 100);
  }

  if (portfolioContainer) {
    setTimeout(() => {
      portfolioContainer.classList.remove("opacity-0");
      portfolioContainer.classList.add("opacity-100");
    }, 300);
  }

  // Scroll logic for the header
  let lastScrollY = window.scrollY;
  let isScrollingDown = false;
  let ticking = false;
  
  const updateMobileSpacer = () => {
    const main = document.getElementById("portfolio-projects");
    if (header && main) {
      if (window.innerWidth < 1024) {
        const wasCollapsed = header.dataset.collapsed === "true";
        if (wasCollapsed) {
          header.dataset.collapsed = "false";
        }
        // Force reflow to get true expanded height
        const headerHeight = header.offsetHeight;
        main.style.marginTop = `${headerHeight}px`;
        if (wasCollapsed) {
          header.dataset.collapsed = "true";
        }
      } else {
        main.style.marginTop = "0px";
      }
    }
  };

  const updateScrollState = () => {
    const latestScrollY = window.scrollY;
    
    // We start applying styles when Scrolled down (more than 20px)
    const isScrolled = latestScrollY > 20;

    // Smooth hysteresis to avoid jitter on micro-scrolls
    if (latestScrollY > lastScrollY + 15) {
      isScrollingDown = true;
    } else if (latestScrollY < lastScrollY - 15) {
      isScrollingDown = false;
    }
    
    if (header) {
      // Desktop doesn't collapse, only mobile.
      const shouldCollapse = isScrollingDown && latestScrollY > 80;
      
      header.dataset.scrolled = isScrolled ? "true" : "false";
      
      // Update the collapsed state only if it changes to prevent DOM thrashing
      const isCurrentlyCollapsed = header.dataset.collapsed === "true";
      if (isCurrentlyCollapsed !== shouldCollapse) {
        header.dataset.collapsed = shouldCollapse ? "true" : "false";
      }
    }

    // Keep scroll within positive boundaries
    lastScrollY = Math.max(0, latestScrollY);
    ticking = false;
  };

  const handleScroll = () => {
    if (!ticking) {
      window.requestAnimationFrame(updateScrollState);
      ticking = true;
    }
  };

  window.addEventListener('scroll', handleScroll, { passive: true });
  window.addEventListener('resize', updateMobileSpacer, { passive: true });
  
  // Initialize once
  setTimeout(updateMobileSpacer, 50);
  updateScrollState();

  // Fetch projects and render
  fetch('/projects.md')
    .then(res => res.text())
    .then(md => {
      const projects = parseProjectsMarkdown(md);
      if (portfolioContainer) {
        portfolioContainer.innerHTML = projects.map(createProjectCard).join('');
        
        // Re-attach IntersectionObserver for new elements
        const projectWrappers = document.querySelectorAll(".project-wrapper");
        if ("IntersectionObserver" in window) {
          const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
              if (entry.isIntersecting) {
                entry.target.classList.remove("opacity-0", "scale-95", "translate-y-8");
                entry.target.classList.add("opacity-100", "scale-100", "translate-y-0");
                observer.unobserve(entry.target);
              }
            });
          }, {
            root: null,
            threshold: 0.1,
            rootMargin: "0px 0px -5% 0px"
          });

          projectWrappers.forEach(wrapper => {
            observer.observe(wrapper);
          });
        } else {
          projectWrappers.forEach(wrapper => {
            wrapper.classList.remove("opacity-0", "scale-95", "translate-y-8");
            wrapper.classList.add("opacity-100", "scale-100", "translate-y-0");
          });
        }
      }
    })
    .catch(err => console.error("Failed to fetch projects.md:", err));
});
