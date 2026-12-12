import { Fragment, memo, useId } from 'react';
import type { AvatarConfig } from './avatars';
import { avatarAsset, avatarBackgroundAsset, avatarLayers, backCollarCutouts, fullCoveralls, longSleevedShirts, type AvatarLayer } from './avatarImages';

export function AvatarBackdrop({ background }: { background: AvatarConfig['background'] }) {
  const src = avatarBackgroundAsset(background);
  return src ? <img className="avatar-backdrop" src={src} alt="" draggable={false} /> : null;
}

export function AvatarGarmentImage({ file }: { file: string }) {
  const id = `garment-collar-${useId().replace(/:/g, '')}`;
  const cutout = backCollarCutouts[file];
  return <>
    {cutout && <defs><mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="1254" height="1254">
      <rect width="1254" height="1254" fill="white" /><path d={cutout} fill="black" />
    </mask></defs>}
    <image href={avatarAsset(file)} width="1254" height="1254" mask={cutout ? `url(#${id})` : undefined} />
  </>;
}

function ForegroundHeadgear({ layer }: { layer: AvatarLayer }) {
  const id = `headgear-${useId().replace(/:/g, '')}`;
  // Crown underside and far headphone cup sit behind the head. The near cup
  // and headband can pass over the hair, matching the three-quarter portrait.
  return <svg className={layer.className} data-layer={layer.id} viewBox="0 0 1254 1254" aria-hidden="true">
    <defs>{layer.mask === 'crown-front' ? <clipPath id={id}><path d="M0 0H1254V354H786Q625 310 464 354H0Z" /></clipPath> : <>
      <linearGradient id={`${id}-recede`} gradientUnits="userSpaceOnUse" x1="640" y1="0" x2="755" y2="0"><stop stopColor="white" /><stop offset="1" stopColor="black" /></linearGradient>
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="1254" height="1254"><rect x="350" y="110" width="510" height="225" fill={`url(#${id}-recede)`} /><rect x="350" y="320" width="185" height="205" rx="12" fill="white" /></mask>
    </>}</defs>
    <image href={avatarAsset(layer.file)} width="1254" height="1254" {...(layer.mask === 'crown-front' ? { clipPath: `url(#${id})` } : { mask: `url(#${id})` })} />
  </svg>;
}

function SleevedBase({ layer, suit, openFront = false }: { layer: AvatarLayer; suit: boolean; openFront?: boolean }) {
  const id = `sleeved-base-${useId().replace(/:/g, '')}`;
  return <svg className={layer.className} data-layer={layer.id} viewBox="0 0 1254 1254" aria-hidden="true">
    <defs>
      <filter id={`${id}-skin`} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  20 0 -20 0 0" /><feComponentTransfer><feFuncA type="discrete" tableValues="0 1" /></feComponentTransfer></filter>
      <clipPath id={`${id}-wrists`}><rect x="330" y="750" width="580" height="90" /></clipPath>
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="1254" height="1254"><rect width="1254" height="1254" fill="white" /><rect x="330" y="525" width="580" height="225" fill="black" /><image href={avatarAsset(layer.file)} width="1254" height="1254" filter={`url(#${id}-skin)`} clipPath={`url(#${id}-wrists)`} /><rect x="535" y="525" width="180" height="55" fill="white" />{openFront && <rect x="575" y="550" width="141" height="220" fill="white" />}<ellipse cx="490" cy="742" rx="21" ry="29" fill="white" /><ellipse cx="789" cy="742" rx="21" ry="29" fill="white" />{suit && <rect x="448" y="827" width="355" height="200" fill="black" />}</mask>
    </defs>
    <image href={avatarAsset(layer.file)} width="1254" height="1254" mask={`url(#${id})`} />
  </svg>;
}

function ForegroundHead({ layer }: { layer: AvatarLayer }) {
  const id = `head-skin-${useId().replace(/:/g, '')}`;
  // Reuse the exact selected skin's head, above collars but below hair/accessories.
  // The alpha of the base image preserves the original face and ear contour.
  return <svg className={layer.className} data-layer={layer.id} viewBox="0 0 1254 1254" aria-hidden="true">
    <defs><clipPath id={id}><rect x="385" y="140" width="450" height="385" /></clipPath></defs>
    <image href={avatarAsset(layer.file)} width="1254" height="1254" clipPath={`url(#${id})`} />
  </svg>;
}

function NeckSkin({ file, deepV }: { file: string; deepV: boolean }) {
  const id = `neck-skin-${useId().replace(/:/g, '')}`;
  // The base clothes are baked into the PNG. Reuse only the exposed neck
  // and extend its skin tone into the open V of the gi.
  return <svg className="avatar-base-layer" data-layer="neck-skin" viewBox="0 0 1254 1254" aria-hidden="true">
    <defs><clipPath id={id}><path d={deepV
      ? 'M555 523H697Q693 570 672 614L657 644L579 555Z'
      : 'M572 523H689Q689 535 700 546Q710 564 701 581Q695 593 669 592Q635 588 619 576L584 541Z'} /></clipPath></defs>
    <g clipPath={`url(#${id})`}><image href={avatarAsset(file)} width="1254" height="1254"
      transform={deepV ? 'translate(650 523) scale(1.3 2.1) translate(-650 -523)' : undefined} /></g>
  </svg>;
}

function CoverallBase({ layer, gloves }: { layer: AvatarLayer; gloves: boolean }) {
  const id = `coverall-base-${useId().replace(/:/g, '')}`;
  // The coverall has its own sleeves, trousers and shoes. Only the head,
  // neck and skin below its cuffs come from the selected base.
  return <svg className={layer.className} data-layer={layer.id} viewBox="0 0 1254 1254" aria-hidden="true">
    <defs><clipPath id={id}><path d="M0 0H1254V529H692V557H600L577 529H0Z" />
      {!gloves && <path d="M395 736Q430 687 479 707L520 749V836H395Z M775 747Q796 690 846 715L860 757V830H775Z" />}
    </clipPath></defs>
    <image href={avatarAsset(layer.file)} width="1254" height="1254" clipPath={`url(#${id})`} />
  </svg>;
}

function ForegroundHands({ file, sleeves }: { file: string; sleeves: boolean }) {
  const id = useId().replace(/:/g, '');
  const top = sleeves ? 750 : 718;
  // Reuse each skin's unchanged base pixels. A native SVG color mask excludes
  // blue fabric/shorts, so only hands are composited over the garment.
  return <svg className="avatar-hands-layer" data-layer="hands" viewBox="0 0 1254 1254" aria-hidden="true">
    <defs><filter id={`${id}-skin`} colorInterpolationFilters="sRGB" x="0" y="0" width="1254" height="1254" filterUnits="userSpaceOnUse">
      <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  20 0 -20 0 0" />
      <feComponentTransfer><feFuncA type="discrete" tableValues="0 1" /></feComponentTransfer><feComposite operator="in" in2="SourceAlpha" />
    </filter><mask id={`${id}-mask`} maskUnits="userSpaceOnUse" x="0" y="0" width="1254" height="1254"><image href={avatarAsset(file)} width="1254" height="1254" filter={`url(#${id}-skin)`} /></mask>
    <clipPath id={`${id}-clip`}>{sleeves ? <><path d="M420 770Q438 761 447 746L462 725Q473 713 480 722L479 740Q501 736 523 755L550 780V840H420Z" /><path d="M764 775L765 737Q778 718 790 737L792 750Q817 750 845 775L860 800V840H764Z" /></> : <><rect x="422" y={top} width="128" height={832 - top} /><rect x="765" y={top} width="92" height={832 - top} /></>}</clipPath></defs>
    <image href={avatarAsset(file)} width="1254" height="1254" mask={`url(#${id}-mask)`} clipPath={`url(#${id}-clip)`} />
  </svg>;
}

export const AvatarArt = memo(function AvatarArt({ avatar, portrait = false, waistUp = false, className = '' }: { avatar: AvatarConfig; portrait?: boolean; waistUp?: boolean; className?: string }) {
  const layers = avatarLayers(avatar);
  const tallHead = ['top-hat', 'crown', 'bunny-ears', 'cowboy-hat', 'wizard-hat', 'beanie', 'pirate-hat', 'chef-hat', 'grand-wizard-hat', 'jester-hat', 'santa-hat', 'firefighter-helmet', 'detective-hat'].includes(avatar.head)
    || (avatar.head === 'none' && ['long-topknot', 'punk-mohawk', 'retro-pompadour', 'high-pigtails'].includes(avatar.hair));
  return <span className={`avatar-art ${portrait ? 'avatar-portrait' : ''} ${waistUp ? 'avatar-waist-up' : ''} ${tallHead ? 'has-tall-head' : ''} ${className}`} aria-hidden="true" data-avatar-renderer="images" data-avatar-hair={avatar.hair} data-avatar-head={avatar.head}>
    <span className="avatar-composition">{layers.map(layer => {
      if (layer.id === 'base') {
        const coverall = fullCoveralls.has(avatar.shirt);
        if (coverall || avatar.shirt === 'formal-suit') return <Fragment key={layer.id}>
          {coverall ? <CoverallBase layer={layer} gloves={avatar.shirt === 'astronaut-suit'} /> : <SleevedBase layer={layer} suit />}
          <NeckSkin file={layer.file} deepV={avatar.shirt === 'jiu-jitsu-gi'} />
        </Fragment>;
        if (longSleevedShirts.has(avatar.shirt)) return <SleevedBase key={layer.id} layer={layer} suit={false} openFront={avatar.shirt === 'wizard-robe' || avatar.shirt === 'yellow-raincoat'} />;
      }
      if (layer.mask === 'head-skin') return <ForegroundHead key={layer.id} layer={layer} />;
      if (layer.mask === 'hands') return !portrait && <ForegroundHands key={layer.id} file={layer.file} sleeves={longSleevedShirts.has(avatar.shirt) || fullCoveralls.has(avatar.shirt)} />;
      if (layer.mask) return <ForegroundHeadgear key={layer.id} layer={layer} />;
      if (layer.id === 'shirt' && backCollarCutouts[layer.file]) return <svg key={layer.id} className={layer.className} data-layer={layer.id} viewBox="0 0 1254 1254" aria-hidden="true">
        <AvatarGarmentImage file={layer.file} />
      </svg>;
      return <img key={layer.id} className={layer.className} data-layer={layer.id} src={avatarAsset(layer.file)} alt="" draggable={false} />;
    })}</span>
  </span>;
});
