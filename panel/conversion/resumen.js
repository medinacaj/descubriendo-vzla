const offer = document.querySelector("form.offer");
if (offer) {
  const preview = offer.querySelector(".review-choice");
  const update = () => {
    const tier = offer.querySelector(".tier input:checked");
    if (!tier) return;
    const card = tier.closest("label");
    const name = card.querySelector("b").textContent;
    const rate = card.querySelector("strong").textContent;
    const campaign = ["premium", "sponsor"].includes(tier.value);
    const plan = offer.querySelector("select[name=plan]");
    const space = campaign
      ? (plan?.selectedOptions[0]?.textContent || "Hospedajes")
      : "Directorio comercial";
    preview.querySelector("b").textContent = name + " · " + rate;
    preview.querySelector("span").textContent = space;
    preview.querySelector("p").textContent = tier.value === "free"
      ? "Revisaremos la información antes de publicar tu ficha gratuita."
      : "Enviar la solicitud es gratis. Espera la aprobación antes de transferir. Verificamos cada abono manualmente.";
    preview.hidden = false;
    offer.querySelector(".payment-help").hidden = true;
  };
  offer.addEventListener("change", update);
  window.addEventListener("pageshow", update);
  update();
}
