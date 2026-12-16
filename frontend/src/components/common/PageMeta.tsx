import { useEffect } from 'react';

export function PageMeta({ title, description, privatePage = false }: { title: string; description: string; privatePage?: boolean }) {
  useEffect(() => {
    const previousTitle = document.title;
    const descriptionTag = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const previousDescription = descriptionTag?.content;
    const robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const createdRobots = !robots;
    const robotsTag = robots || document.createElement('meta');
    robotsTag.name = 'robots';
    robotsTag.content = privatePage ? 'noindex, nofollow' : 'index, follow';
    if (createdRobots) document.head.appendChild(robotsTag);
    document.title = title;
    if (descriptionTag) descriptionTag.content = description;
    return () => {
      document.title = previousTitle;
      if (descriptionTag && previousDescription) descriptionTag.content = previousDescription;
      if (createdRobots) robotsTag.remove();
      else robotsTag.content = 'index, follow';
    };
  }, [title, description, privatePage]);
  return null;
}
