    if (rail.querySelectorAll("[data-screen-link]").length > 4) {
      const find = document.createElement("input");
      find.type = "search";
      find.placeholder = "Buscar en el menú";
      find.setAttribute("aria-label", find.placeholder);
      find.className = "section-search";
      const result = document.createElement("p");
      result.setAttribute("role", "status");
      result.className = "menu-result";
      const navigation = rail.querySelector("nav");
      navigation.before(find, result);
      const normalize = (value) => value.toLowerCase().normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "").trim();
      const filterMenu = () => {
        const term = normalize(find.value);
        let shown = 0;
        for (const group of navigation.querySelectorAll(".nav-group")) {
          const links = group.querySelectorAll("a[data-screen-link]");
          if (!links.length) continue;
          let matches = 0;
          for (const a of links) {
            a.hidden = !normalize(a.textContent).includes(term);
            if (!a.hidden) matches++;
          }
          group.hidden = !matches;
          shown += matches;
        }
        result.textContent = term && !shown ? "Sin coincidencias. Prueba otro nombre." : "";
      };
      find.addEventListener("input", filterMenu);
      find.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && find.value) {
          event.preventDefault();
          event.stopPropagation();
          find.value = "";
          filterMenu();
        }
      });
    }
