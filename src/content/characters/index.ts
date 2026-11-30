import { defineContentModule } from "@/core/content/ContentModule";
import characters from "./characters.yaml";
import itakura from "./itakura.yaml";
import izumo from "./izumo.yaml";
import stage from "./stage.yaml";

/** The cast. Characters are global so any act can use them. */
export default defineContentModule({
  id: "characters",
  config: {
    characters: [characters, izumo, itakura],
  },
  gameConfig: {
    stage: [stage],
  },
});
