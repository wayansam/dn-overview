import { Image } from "antd";
import erosionT2EnhancementImg from "../../../assets/help/erosion-jade-tier2-enhancement.png";
import erosionT2Plus16Img from "../../../assets/help/erosion-jade-tier2-plus16-20.png";
import goldDragonJadeEnhancementImg from "../../../assets/help/gold-dragon-jade-enhancement.png";
import {
  PatchNoteLink,
  PatchNoteSection,
} from "../../../components/PatchNoteLink";
import { TAB_KEY } from "../../../constants/Common.constants";
import { equipmentCraftOpt } from "../../../constants/InGame.constants";
import { HelpItem } from "./helpItem.type";

export const jadeHelpItems: HelpItem[] = [
  {
    key: TAB_KEY.jadeLunar,
    label: TAB_KEY.jadeLunar,
    children: (
      <div>
        <p>
          <b>~Craft Section~</b>
        </p>
        <p>
          <b>
            The Max settings for armor is only available with tier 2 Ancient
            Armor and its upgrade (can put additional attack jade in it) & VIP
            ring (put additional defense jade in it start from Evo Ring).
          </b>
        </p>
        <p>
          To use the calculator, please select the equipment you want to
          calculate.
        </p>
        <p>
          You can always open Craft Reference if you are not sure about the
          number.
        </p>
        <p>
          Please add the quantity so it can calculate precisely based on your
          need.
        </p>
        <p>
          Select the From &#38; To option in correct progression of the
          equipment. &#40;
          {equipmentCraftOpt.map((item) => item.label).join(" > ")} &#41;
        </p>
        <p>
          Calculated material only shown when you input the correct amount,
          From, To and select the equipment.
        </p>
        <p>
          <i>
            You can always custom input everything in tab Quantity, From, and
            To, but remember your custom input will be override by The
            Settings if you change it.
          </i>
        </p>
        <p>
          <i>
            Best way to do this is setup everything in common from settings,
            then adjust things you needed.
          </i>
        </p>
        <p>
          <b>~Enhance Section~</b>
        </p>
        <p>
          <b>
            Enhancing lunar dragon jade only available for 'Ancient grade'
            jade. And the stat increase is added to your current jade stat.
          </b>
        </p>
        <p>
          To use the calculator, please filled in Jade type, then amount and
          range (current enhance level to your target).
        </p>
        <p>
          Main Weapon Attack Dragon Jade does not have Final Damage as an
          additional stat. Final Damage only appears with a value of 150 at
          +20.
        </p>
        <p>
          <i>
            Enhance list limited to 2 (because only 2 type, attack & defense).
            But the list inside you can put up to 20 depends on your current
            plan.
          </i>
        </p>
        <p>
          <i>
            You can check which input is not correct in below warning message
            (yellow text).
          </i>
        </p>
        <p>
          <b>~Evolve to Unique~</b>
        </p>
        <p>
          A +20 Ancient Lunar Eclipse Dragon Jade can evolve into a Collapse
          Dragon Jade (Unique) with a Collapse Jewel (Unique). Tick "Evolve" on
          an enhance item whose range ends at +20 to add the jewel materials and
          the basic stat change. Add-on stats and skill effects are retained.
        </p>
        <PatchNoteLink
          href="https://patchnote.dragonnest.com/sea/108/c/5"
          label="Lunar Eclipse Dragon Jade Ancient Grade – Enhancement"
        />
        <PatchNoteLink
          href="https://patchnote.dragonnest.com/sea/166/c/4"
          label="Collapse Dragon Jade (Unique)"
        />
      </div>
    ),
  },
  {
    key: TAB_KEY.jadeSkill,
    label: TAB_KEY.jadeSkill,
    children: (
      <div>
        <p>
          <b>
            After +10, all jade enhancement will have probability to fail,
            proceed with caution.
          </b>
        </p>
        <p>To use the calculator, please drag the pointer.</p>
        <p>
          [Transcendence] Dreamy Dragon Jade goes up to +15 with Ritual of
          Dreams and, from +6, Transcendent Reflux Stone, both from High Tide
          Cloister bosses. It might fail from +6 onward. It enhances the same
          skill as Dreamy Dragon Jade, so the two can't be equipped together.
          Every level has Cooldown -20% and All Attribute ATK +10%.
        </p>
        <p>
          A +16 to +20 Dreamy Dragon Jade can be evolved with a Key of
          Transcendence into a +6 to +10 [Transcendence] Dreamy Dragon Jade of
          the same class.
        </p>
        <p>
          The 6th Skill Dragon Jade slot costs 250 Tidal Current Stone and
          100,000 Gold to unlock.
        </p>
        <PatchNoteSection
          entries={[
            {
              href: "https://patchnote.dragonnest.com/sea/138/c/3",
              label: "Dimensional Dragon Jade",
            },
            {
              href: "https://patchnote.dragonnest.com/sea/160/c/4",
              label: "Otherworldly Dragon Jade",
            },
            {
              href: "https://patchnote.dragonnest.com/sea/205/c/6",
              label: "[Transcendence] Dreamy Dragon Jade",
            },
            {
              href: "https://patchnote.dragonnest.com/sea/205/c/7",
              label: "High Tide Cloister",
            },
          ]}
        />
      </div>
    ),
  },
  {
    key: TAB_KEY.jadeErosion,
    label: TAB_KEY.jadeErosion,
    children: (
      <div>
        <p>
          <b>
            Pick the Jade Tier first. Tier 2 is evolved from a Tier 1 +20 jade.
          </b>
        </p>
        <p>To use the calculator, please drag the pointer.</p>
        <p>
          <i>
            Every Tier 2 level can fail (failing never breaks or lowers the
            jade, but the materials are used up), proceed with caution.
            Success goes from 15% at +1 down to 7% at +15 (community table,
            not in a patch note) and 5% from +16 to +20.
          </i>
        </p>
        <p>
          <i>
            Tier 2 +1 to +15 each cost 10 Concentrated Erosion Fragment, 300
            Gold Lotus Crown and 5,000 Gold. +16 to +20 (added April 2026)
            succeed 5% of the time and cost 20 to 50 Concentrated Erosion
            Fragment, 300 Gold Lotus Crown and 10,000 Gold per attempt. A
            failed attempt still uses up the materials, and the calculator
            counts one attempt per level.
          </i>
        </p>
        <PatchNoteSection
          entries={[
            {
              href: "https://patchnote.dragonnest.com/sea/81/c/3",
              label: "Erosion Conqueror Jade Tier 2 (+0 to +15)",
            },
            {
              href: "https://patchnote.dragonnest.com/sea/180/c/7",
              label: "Erosion Conqueror Jade Tier 2 (+16 to +20)",
            },
          ]}
        />
        <p>
          Community tables used for the Tier 2 success rates.{" "}
          <i>Click a table to view it in full screen.</i>
        </p>
        <Image
          src={erosionT2EnhancementImg}
          alt="Erosion Conqueror Jade Tier 2 +0 to +15 enhancement table"
          style={{ maxWidth: "100%", height: "auto" }}
        />
        <p>
          Special Thanks <i>~BananaCredits~</i>
        </p>
        <Image
          src={erosionT2Plus16Img}
          alt="Erosion Conqueror Jade Tier 2 +16 to +20 enhancement table"
          style={{ maxWidth: "100%", height: "auto" }}
        />
        <p>
          <i>+16 to +20 table: author not credited on the image.</i>
        </p>
      </div>
    ),
  },
  {
    key: TAB_KEY.jadeCollapse,
    label: TAB_KEY.jadeCollapse,
    children: (
      <div>
        <p>
          To use the calculator, please filled in Jade type, then amount and
          range (current enhance level to your target). Check the craft
          checkbox to include the material into calculation.
        </p>
        <p>
          <i>
            Enhance list limited to 2 (because only 2 type, attack & defense).
            But the list inside you can put up to 20 depends on your current
            plan.
          </i>
        </p>
        <p>
          <i>
            You can check which input is not correct in below warning message
            (yellow text).
          </i>
        </p>
        <PatchNoteLink
          href="https://patchnote.dragonnest.com/sea/160/c/2"
          label="Collapse Dragon Jade"
        />
        <PatchNoteLink
          href="https://patchnote.dragonnest.com/sea/180/c/3"
          label="Collapse Dragon Jade (Epic) – Enhancement Expansion"
        />
      </div>
    ),
  },
  {
    key: TAB_KEY.jadeDeepVariant,
    label: TAB_KEY.jadeDeepVariant,
    children: (
      <div>
        <p>
          <b>
            This jade slot only available on certain type of equipment, please
            refer to patch note below.
          </b>
        </p>
        <p>Go to blacksmith to craft this jade.</p>
        <p>Only Corupted Origin is tradable, other materials is not.</p>
        <p>
          <b>~Unique Section~</b>
        </p>
        <p>To use the calculator, please drag the pointer.</p>
        <p>Hover to setting option to find out about what it needed.</p>
        <p>
          <b>~Legend/Ancient Section~</b>
        </p>
        <p>
          To use the calculator, please filled in the range (current enhance
          level to your target).
        </p>
        <p>
          Enhancement can be done on Legend grade and Ancient grade. If you
          evolve the Legend to Ancient, the enhancement level will be
          maintained.
        </p>
        <PatchNoteSection
          entries={[
            {
              href: "https://patchnote.dragonnest.com/sea/166/c/2",
              label: "Deeply Rooted Variant Dragon Jade",
            },
          ]}
        />
        <p>Special Thanks</p>
        <p>
          <i>~BananaCredits~</i>
        </p>
      </div>
    ),
  },
  {
    key: TAB_KEY.jadeGoldDragon,
    label: TAB_KEY.jadeGoldDragon,
    children: (
      <div>
        <p>
          <b>
            Expand the Ancient Dragon Equipment slot with Guardian's Blessing
            (Blacksmith craft) before equipping this jade.
          </b>
        </p>
        <p>
          Golden Memory drops from Gold Dragon Nest. Blessed Gold Dragon's
          Dragon Jade cannot be enhanced.
        </p>
        <p>
          To use the calculator, please select the parts you want to calculate,
          then set the range (current enhance level to your target) for all
          parts in Settings, or click From/To in the table to set each part.
          Turn on Craft for a part to include its craft mats (5 Golden Memory,
          25 Faded Memory, 100,000 Gold).
        </p>
        <p>Faded Memory can be bought from the Trading House.</p>
        <p>
          <i>
            Enhancing beyond +5 can fail, and a failed attempt destroys the
            jade.
          </i>
        </p>
        <PatchNoteLink
          href="https://patchnote.dragonnest.com/sea/174/c/4"
          label="Gold Dragon's Dragon Jade"
        />
        <p>
          <i>Click the table below to view it in full screen.</i>
        </p>
        <Image
          src={goldDragonJadeEnhancementImg}
          alt="Gold Dragon Jade enhancement table"
          style={{ maxWidth: "100%", height: "auto" }}
        />
        <p>Special Thanks</p>
        <p>
          <i>~BananaCredits~</i>
        </p>
      </div>
    ),
  },
];
