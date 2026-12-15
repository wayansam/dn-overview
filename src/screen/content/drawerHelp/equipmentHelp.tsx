import { PatchNoteSection } from "../../../components/PatchNoteLink";
import { TAB_KEY } from "../../../constants/Common.constants";
import { HelpItem } from "./helpItem.type";

export const equipmentHelpItems: HelpItem[] = [
  {
    key: TAB_KEY.eqAncient,
    label: TAB_KEY.eqAncient,
    children: (
      <div>
        <p>
          <b>
            For the mentioned weapon is Tier 2 Ancient Weapon, so you at least
            need to have +0 tier 2 ancient weapon first.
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
          Select the From &#38; To option in correct progression of the
          equipment. &#40; 0 to 20 &#41;
        </p>
        <p>
          Calculated material only shown when you input the correct From, To
          and select the equipment.
        </p>
        <p>
          <i>
            You can always custom input everything in tab From, and To, but
            remember your custom input will be override by The Settings if you
            change it.
          </i>
        </p>
        <p>
          <i>
            Best way to do this is setup everything in common from settings,
            then adjust things you needed.
          </i>
        </p>
        <p>
          Version picks the craft table: 1st release, or Aug 2025 (the
          current one, selected by default) for comparison.
        </p>
        <PatchNoteSection
          entries={[
            {
              href: "https://patchnote.dragonnest.com/sea/156/c/2",
              label: "Ancient's Equipment cost change",
            },
          ]}
        />
      </div>
    ),
  },
  {
    key: TAB_KEY.eqNamedEOD,
    label: TAB_KEY.eqNamedEOD,
    children: (
      <div>
        <p>To use the calculator, please drag the pointer.</p>
        <p>
          <i>
            Materials needed to craft one weapon are 10 Guide Star, 80
            Twilight Essence and 25 Gold.
          </i>
        </p>
      </div>
    ),
  },
  {
    key: TAB_KEY.eqBoneDragon,
    label: TAB_KEY.eqBoneDragon,
    children: (
      <div>
        <p>
          <b>
            Bone Armor & Weapon can be obtain via Trading House. Additionally,
            Bone Armor can be obtained by evolving Ancient Armor T2 & Bone
            Weapon from Bone Weapon Pouch.
          </b>
        </p>
        <p>
          To use the calculator, please select the equipment you want to
          calculate.
        </p>
        <p>
          You can always open Mats Reference if you are not sure about the
          number.
        </p>
        <p>
          Select the From &#38; To option in correct progression of the
          equipment &#40;0 to 20&#41;.
        </p>
        <p>
          Version picks the enhancement table: 1st release, or Dec 2026 (the
          current one, selected by default) for comparison.
        </p>
        <p>
          Calculated material only shown when you input the correct From, To
          and select the equipment.
        </p>
        <p>
          <i>
            You can always custom input everything in tab Specific Type, From,
            and To, but remember your custom input will be override by The
            Settings if you change it.
          </i>
        </p>
        <p>
          <i>
            Best way to do this is setup everything in common from settings,
            then adjust things you needed.
          </i>
        </p>
        <PatchNoteSection
          entries={[
            {
              href: "https://patchnote.dragonnest.com/sea/126/c/1",
              label: "Bone Dragon Nest Equipment",
            },
            {
              href: "https://patchnote.dragonnest.com/sea/205/c/11",
              label: "Ancient Dragon Equipment enhancement adjustment",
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
    key: TAB_KEY.eqGoldDragon,
    label: TAB_KEY.eqGoldDragon,
    children: (
      <div>
        <p>
          <b>
            Gold Dragon Armor is evolved from Amplified Ancient Dragon Armor
            +15 or above with an enhanced Gold Dragon's Dragon Jade slot using
            Gold Dragon's Protection Orb, and Gold Dragon Weapon from Blessed
            Amplified Ancient Dragon Weapon +15 or above using Gold Dragon's
            Sharp Jewel. Evolving decreases the enhancement level by 5 (stats
            do not decrease). Gold Dragon Equipment also drops from Gold
            Dragon Nest Hardcore.
          </b>
        </p>
        <p>
          To use the calculator, please select the equipment you want to
          calculate.
        </p>
        <p>
          You can always open Mats Reference if you are not sure about the
          number.
        </p>
        <p>
          Select the From &#38; To option in correct progression of the
          equipment &#40;0 to 20&#41;.
        </p>
        <p>
          Version picks the enhancement table: 1st release, or Dec 2026 (the
          current one, selected by default) for comparison.
        </p>
        <p>
          Calculated material only shown when you input the correct From, To
          and select the equipment.
        </p>
        <p>
          <i>
            You can always custom input everything in tab Specific Type, From,
            and To, but remember your custom input will be override by The
            Settings if you change it.
          </i>
        </p>
        <p>
          <i>
            Best way to do this is setup everything in common from settings,
            then adjust things you needed.
          </i>
        </p>
        <PatchNoteSection
          entries={[
            {
              href: "https://patchnote.dragonnest.com/sea/187/c/2",
              label: "Gold Dragon Equipment",
            },
            {
              href: "https://patchnote.dragonnest.com/sea/205/c/11",
              label: "Gold Dragon Equipment fail deduction adjustment",
            },
          ]}
        />
      </div>
    ),
  },
  {
    key: TAB_KEY.eqEmpressDragon,
    label: TAB_KEY.eqEmpressDragon,
    children: (
      <div>
        <p>
          <b>
            Empress Dragon Equipment is Legend grade. Evolve +15 or higher Gold
            Dragon Armor or Weapons with an Empress Dragon Seal: the
            enhancement level drops by 5 (+15 becomes +10) while seal count and
            stats are kept. Empress Dragon Nest also drops one armor piece in
            Stages 1 and 2 and a weapon (or Weapon Selection Pouch) in Stage 3.
          </b>
        </p>
        <p>
          To use the calculator, please select the equipment you want to
          calculate, then set From &#38; To &#40;0 to 20&#41;. An evolved
          +15 Gold Dragon piece starts at +10.
        </p>
        <p>
          Turn on Include Seal craft to add one crafted Empress Dragon Seal per
          selected piece (25 Crimson Scale Fragment, 150 Violet Gem, 100,000
          Gold). Leave it off for pieces that dropped from the nest, or weapons
          evolved with the Sharp Empress Dragon Seal from the Stage 2 first
          clear.
        </p>
        <p>
          The Jelly shown is the minimum to protect the item from the +6
          attempt onward. The patch note gives no break rate or level drop, so
          only the success rate is summarized.
        </p>
        <PatchNoteSection
          entries={[
            {
              href: "https://patchnote.dragonnest.com/sea/205/c/3",
              label: "Empress Dragon Equipment",
            },
            {
              href: "https://patchnote.dragonnest.com/sea/205/c/1",
              label: "Empress Dragon Nest (drops and shop)",
            },
          ]}
        />
      </div>
    ),
  },
  {
    key: TAB_KEY.eqIonaAcc,
    label: TAB_KEY.eqIonaAcc,
    children: (
      <div>
        <p>
          <b>
            Iona Accessories can be obtain via Merchant Pania or Merchant
            Farvana in certain towns. Additionally, Iona Accessories can be
            obtained by exchanging your Argenta or Gerraint Accessories.
          </b>
        </p>
        <p>
          A +15 Iona Accessory can be evolved into a White Dragon Accessory
          with a Frigid White Dragon Fragment, then enhanced up to +20. The
          calculator continues from Iona +15 into White Dragon +15 to +20.
        </p>
        <p>
          To use the calculator, please select the equipment you want to
          calculate.
        </p>
        <p>
          You can always open Mats Reference if you are not sure about the
          number.
        </p>
        <p>
          Select the From &#38; To option in correct progression of the
          equipment &#40;0 to 20&#41;.
        </p>
        <p>
          Calculated material only shown when you input the correct From, To
          and select the equipment.
        </p>
        <p>
          <i>
            You can always custom input everything in tab Specific Type, From,
            and To, but remember your custom input will be override by The
            Settings if you change it.
          </i>
        </p>
        <p>
          <i>
            Best way to do this is setup everything in common from settings,
            then adjust things you needed.
          </i>
        </p>
        <PatchNoteSection
          entries={[
            {
              href: "https://patchnote.dragonnest.com/sea/111/c/10",
              label: "Iona Accessory",
            },
            {
              href: "https://patchnote.dragonnest.com/sea/126/c/5",
              label: "Iona Accessory New Level release (+4 to +9)",
            },
            {
              href: "https://patchnote.dragonnest.com/sea/144/c/6",
              label: "Iona Accessory New Level release (+10 to +12)",
            },
            {
              href: "https://patchnote.dragonnest.com/sea/162/c/4",
              label: "Iona Accessory New Level release (+13 to +15)",
            },
            {
              href: "https://patchnote.dragonnest.com/sea/177/c/8",
              label: "Iona Accessory evolution to White Dragon Accessory",
            },
            {
              href: "https://patchnote.dragonnest.com/sea/180/c/10",
              label: "White Dragon Accessory New Level release (+16 to +20)",
            },
          ]}
        />
      </div>
    ),
  },
  {
    key: TAB_KEY.eqRubinartAcc,
    label: TAB_KEY.eqRubinartAcc,
    children: (
      <div>
        <p>
          <b>
            Rubinart Accessories are evolved from +15 to +20 Iona Accessories
            using Rubinart's Blood Crystal, bought with Crimson Core at
            Merchant Pania.
          </b>
        </p>
        <p>
          To use the calculator, please select the equipment you want to
          calculate.
        </p>
        <p>
          You can always open Mats Reference if you are not sure about the
          number.
        </p>
        <p>
          Select the From &#38; To option in correct progression of the
          equipment &#40;0 to 8&#41;.
        </p>
        <p>
          Calculated material only shown when you input the correct From, To
          and select the equipment.
        </p>
        <PatchNoteSection
          entries={[
            {
              href: "https://patchnote.dragonnest.com/sea/199/c/5",
              label: "Rubinart Accessory",
            },
          ]}
        />
      </div>
    ),
  },
  {
    key: TAB_KEY.eqKilos,
    label: TAB_KEY.eqKilos,
    children: (
      <div>
        <p>
          <b>
            If you want to only calculate tier 2, please put Tier 1 +20 in
            'From' tab as Tier 2 +0 placeholder.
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
          Select the From &#38; To option in correct progression of the
          equipment. &#40; 0 to 20 in each Tier&#41;
        </p>
        <p>
          Calculated material only shown when you input the correct From, To
          and select the equipment.
        </p>
        <p>
          Please check the 'Evo Tier 2' tab if you want to evolve Tier 1 Kilos
          to Tier 2. Check the 'Change Needle to Craft mats' in setting if you
          want to craft it.
        </p>
        <p>
          <i>
            You can always custom input everything in tab From, and To, but
            remember your custom input will be override by The Settings if you
            change it.
          </i>
        </p>
        <p>
          <i>
            Best way to do this is setup everything in common from settings,
            then adjust things you needed.
          </i>
        </p>
      </div>
    ),
  },
  {
    key: TAB_KEY.eqSpunGold,
    label: TAB_KEY.eqSpunGold,
    children: (
      <div>
        <p>
          <b>
            For the mentioned armor is evolved from Ancient Armor (tier 1 or
            2) & weapon from Otherworldly Ancient Weapon, so you at least need
            to have those item first.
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
          Pick the Spun Gold tier first: Tier 1 goes from +0 to +10, Tier 2
          from +0 to +5. Tier 2 is evolved from a Tier 1 +10 piece with
          Collapsed Dimension Memories; that evolution isn&#39;t counted, since
          the patch note doesn&#39;t give the amount.
        </p>
        <p>
          Select the From &#38; To option in correct progression of the
          equipment.
        </p>
        <p>
          Calculated material only shown when you input the correct From, To
          and select the equipment. Additionally, you can include materials
          for crafting the evolver from Ancient Equipment.
        </p>
        <p>
          <i>
            You can always custom input everything in tab From, and To, but
            remember your custom input will be override by The Settings if you
            change it.
          </i>
        </p>
        <p>
          <i>
            Best way to do this is setup everything in common from settings,
            then adjust things you needed.
          </i>
        </p>
        <PatchNoteSection
          entries={[
            {
              href: "https://patchnote.dragonnest.com/sea/160/c/2",
              label: "Spun Gold Equipment",
            },
            {
              href: "https://patchnote.dragonnest.com/sea/180/c/4",
              label: "Spun Gold Equipment Tier 2",
            },
          ]}
        />
      </div>
    ),
  },
];
