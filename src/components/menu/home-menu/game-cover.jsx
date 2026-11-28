import { h, Fragment } from 'preact';
import { useTranslator } from '@eo-locale/preact';
import { useAtrament, useAtramentState } from 'src/atrament/hooks';

import ContainerImage from 'src/components/ui/container-image';
import Header from 'src/components/ui/header';

const GameCover = () => {
  const { getAssetPath } = useAtrament();
  const translator = useTranslator();
  const atramentState = useAtramentState(['metadata']);
  const { title, author, cover, cover_alt, title_screen_layout } = atramentState.metadata;
  const [ coverImage, coverSize ] = cover ? `${cover}`.split(' ') : [];
  const LayoutElements = {
    cover: coverImage
      ? <ContainerImage src={getAssetPath(coverImage)} options={{ width: coverSize, alt: cover_alt }} />
      : '',
    title: <h1>{title
      ? title.split(':::').map((item) => <Fragment key={item}>{item}<br/></Fragment>)
      : translator.translate('default.title')
    }</h1>,
    author: author
      ? <>{author.split(':::').map((name) => <p key={name}>{name}</p>)}</>
      : <p>{translator.translate('default.author')}</p>
  };
  const layoutConfig = (title_screen_layout || 'cover, title, author');
  const layout = `${layoutConfig}`.split(/\s*,\s*/);
  return (
    <Header>
      {layout.map((item) => LayoutElements[item])}
    </Header>
  )
};

export default GameCover;
