import { h } from 'preact';
import clsx from 'clsx';
import { useEffect, useRef } from 'preact/hooks';
import { useAtrament, useAtramentState } from 'src/atrament/hooks';

// [video]path/to/video.mp4[/video]

const forbiddenAttributes = ['dangerouslySetInnerHTML', 'ref', 'key', 'children'];

const filterAttributes = (options) => Object.fromEntries(
  Object.entries(options).filter(([name, value]) =>
    !/^on/i.test(name)
    && !forbiddenAttributes.includes(name)
    && (value === null || typeof value !== 'object')
  )
);

const Video = ({ options, children }) => {
  const { getAssetPath } = useAtrament();
  const atramentState = useAtramentState(['settings']);
  const videoPlayerRef = useRef(null);
  const { volume, mute } = atramentState.settings;

  useEffect(() => {
    videoPlayerRef.current.volume = volume/100;
  }, [videoPlayerRef, volume]);

  useEffect(() => {
    videoPlayerRef.current.muted = mute;
  }, [videoPlayerRef, mute]);

  return (
    <video
      {...filterAttributes(options)}
      class={clsx('atrament-tag-video', options.class)}
      ref={videoPlayerRef}
      style={{ 'pointer-events': 'none' }}
      width='100%'
      autoplay
      disablePictureInPicture
      loop
      aria-label={options.alt || undefined}
      aria-hidden={options.alt ? undefined : 'true'}
    >
      <source src={getAssetPath(children)} />
    </video>
  );
}

export default {
  tag: 'video',
  tagOptions: { raw: true },
  component: Video
}
