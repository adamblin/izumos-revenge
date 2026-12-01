import { defineContentModule } from "@/core/content/ContentModule";
import characters from "./characters.yaml";
import enku from "./enku.yaml";
import hamajima from "./hamajima.yaml";
import hirata from "./hirata.yaml";
import itakura from "./itakura.yaml";
import izumo from "./izumo.yaml";
import senhime from "./senhime.yaml";
import sugimoto from "./sugimoto.yaml";
import tadakatsu from "./tadakatsu.yaml";
import tokugawa from "./tokugawa.yaml";
import torakichi from "./torakichi.yaml";
import umekichi from "./umekichi.yaml";
import stage from "./stage.yaml";

/** The cast. Characters are global so any act can use them. */
export default defineContentModule({
  id: "characters",
  config: {
    characters: [
      characters,
      enku,
      hamajima,
      hirata,
      itakura,
      izumo,
      senhime,
      sugimoto,
      tadakatsu,
      tokugawa,
      torakichi,
      umekichi,
    ],
  },
  gameConfig: {
    stage: [stage],
  },
});
