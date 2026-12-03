import { profile, projects, skills, education } from "../utils/data.js";

function answer(question) {
  const q = question.normalize("NFKC").toLocaleLowerCase().replace(/[^\\p{L}\\p{N}]+/gu, " ").trim();
  if (!q) return "Type a question about Deep Sharma or the project archive.";
  if (q.includes("attendx")) return projects.find((project) => project.name.toLowerCase() === "attendx")?.desc || "AttendX is in the project archive.";
  if (q.includes("blindside")) return projects.find((project) => project.name.toLowerCase() === "blindside")?.desc || "BlindSide is in the project archive.";
  if (q.includes("study") || q.includes("education")) return education[0] ? `${education[0].role} at ${education[0].org}.` : "Education details are not available yet.";
  if (q.includes("technology") || q.includes("tech") || q.includes("skill")) return skills.map((skill) => skill.items).filter(Boolean).join("; ") || "Skills are not available yet.";
  if (q.includes("contact") || q.includes("reach")) return `You can reach Deep at ${profile.email} or ${profile.phone}.`;
  if (q.includes("who") || q.includes("deep")) return `${profile.alias} is a ${profile.role}.`;
  if (q.includes("built") || q.includes("project")) return projects.map((project) => project.name).join(", ") + ".";
  return "Ask me about Deep Sharma, projects, technologies, education, or contact details.";
}

export function initLumos(root) {
  if (!root) return;
  const form = root.querySelector("form");
  const input = root.querySelector("input");
  const output = root.querySelector("[data-lumos-output]");
  if (!form || !input || !output) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question) {
      output.textContent = "Type a question about Deep Sharma or the project archive.";
      input.focus();
      return;
    }
    output.textContent = answer(question);
    input.value = "";
  });
}
