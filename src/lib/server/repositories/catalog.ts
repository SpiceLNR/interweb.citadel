import { data as d } from './data.ts';
import { goals, ownerView } from './financial.ts';
import type { Catalog } from '../../schemas/content.ts';
import type { Locale } from '../../types/locale.ts';
import type { Card, Detail, Facet, List, Section } from '../../types/views.ts';
import { label, translated } from '../../i18n/content.ts';
import { asset } from '../../i18n/paths.ts';
import { ui } from '../../i18n/ui.ts';
import { memberRole, projectRoles } from '../../features/community.ts';
type Entity = Catalog[
  'projects' | 'people' | 'events' | 'publications'][number];
export function repositories(l: Locale) {
  const dirs = (ids: string[]) =>
    d.directions.filter((x) => ids.includes(x.id)).map(direction);
  const term = (group: keyof Catalog['taxonomy'], id: string) =>
    label(d.taxonomy[group].find((x) => x.id === id)!.label, l);
  const newest = (items: Card[]) =>
    items.sort(
      (a, b) =>
        (b.date ?? '').localeCompare(a.date ?? '') || a.id.localeCompare(b.id),
    );
  function directionCover(direction: string | undefined): Card['image'] {
    return d.directions.some((item) => item.id === direction)
      ? { src: asset('media/cover-' + direction + '.webp'), alt: '' }
      : undefined;
  }
  function basic(x: Entity, prefix: string, badge: string): Card {
    const t = translated(x.translations, l, x.originalLocale);
    const primaryDirection = x.directionIds[0];
    const upload =
      'coverUpload' in x && x.coverUpload
        ? {
            src: asset(x.coverUpload.slice(1)),
            alt: x.coverDescription || t.title,
          }
        : undefined;
    const m =
      'coverId' in x ? d.media.find((v) => v.id === x.coverId) : undefined;
    return {
      id: x.id,
      path: prefix + x.slug + '/',
      title: t.title,
      summary: t.summary,
      searchText: t.body?.join(' '),
      lang: t.lang,
      demo: x.demo,
      badge,
      direction: primaryDirection ?? '',
      date: 'date' in x ? x.date : undefined,
      image:
        upload ??
        (m && m.kind !== 'embed'
          ? {
              src: m.kind === 'local' ? asset(m.src) : m.src,
              alt: label(m.alt, l),
            }
          : undefined) ??
        (prefix === '/projects/' || prefix === '/chronicle/'
          ? directionCover(primaryDirection)
          : undefined),
      facets: {
        direction: x.directionIds,
        project: 'projectIds' in x ? x.projectIds : undefined,
        author: 'authorIds' in x ? x.authorIds : undefined,
        platform: 'platformIds' in x ? x.platformIds : undefined,
        year: 'date' in x ? [x.date.slice(0, 4)] : undefined,
        kind: 'kindId' in x ? [x.kindId] : undefined,
        tag: 'tags' in x ? x.tags : undefined,
      },
    };
  }
  function direction(x: Catalog['directions'][number]): Card {
    const t = translated(x.translations, l);
    return {
      id: x.id,
      path: '/directions/' + x.id + '/',
      title: t.title,
      summary: t.summary,
      lang: t.lang,
      demo: false,
      badge: ui(l, 'direction'),
      direction: x.id,
      image: directionCover(x.id),
      facets: { direction: [x.id] },
    };
  }
  const pub = (x: Catalog['publications'][number]) => {
    const linked = x.projectIds
      .map((id) => d.projects.find((project) => project.id === id)!)
      .filter(Boolean);
    const directionIds = x.directionIds.length
      ? x.directionIds
      : [...new Set(linked.flatMap((project) => project.directionIds))];
    return {
      ...basic({ ...x, directionIds }, '/chronicle/', term('kinds', x.kindId)),
      projectTitles: linked.map(
        (project) =>
          translated(project.translations, l, project.originalLocale).title,
      ),
    };
  };
  const proj = (x: Catalog['projects'][number]) => ({
    ...basic(
      x,
      '/projects/',
      dirs(x.directionIds)[0]?.title ?? ui(l, 'project'),
    ),
    date: x.created,
  });
  const evt = (x: Catalog['events'][number]) =>
    basic(x, '/archives/events/', ui(l, 'event'));
  const person = (x: Catalog['people'][number]) => {
    const role = x.personaStatus ? 'masquerade' : memberRole(x.history);
    const mode = x.personaSupport;
    const recipient =
      mode === 'stage_owner' || mode === 'stage_performer'
        ? d.people.find(
            (p) =>
              p.id === x.publicCredits.find((c) => c.role === mode)?.personId,
          )
        : undefined;
    const card = basic(x, '/network/people/', ui(l, role));
    const directionLabels = dirs(x.directionIds).map((d) => ({
      id: d.id,
      title: d.title,
    }));
    return {
      ...card,
      avatar: x.avatarUpload
        ? asset(x.avatarUpload.slice(1))
        : x.avatar
          ? asset(x.avatar)
          : undefined,
      persona: Boolean(x.personaStatus),
      archived: x.personaStatus === 'stage_archive',
      badge:
        x.personaStatus === 'stage_archive'
          ? ui(l, 'stage_archive')
          : card.badge,
      studioSupport: Boolean(x.personaStatus && (!mode || mode === 'studio')),
      beneficiary:
        recipient &&
        translated(recipient.translations, l, recipient.originalLocale).title,
      supportUrl: recipient?.supportUrl ?? x.supportUrl,
      directionLabels,
      projectTitles: d.projects
        .filter((p) => projectRoles(p, x.id).length)
        .map((p) => proj(p).title),
      searchText: [
        translated(x.translations, l, x.originalLocale).body?.join(' '),
        ...directionLabels.map((d) => d.title),
      ]
        .filter(Boolean)
        .join(' '),
      facets: { ...card.facets, role: [role] },
    };
  };
  const platform = (x: Catalog['platforms'][number]) => ({
    name: label(x.name, l),
    url: x.url,
    demo: x.demo,
    opened: x.opened,
    closed: x.closed,
    owner: ownerView(x.owner, l),
  });
  const PublicationRepository = {
    all: () => newest(d.publications.map(pub)),
    featured: () => newest(d.publications.filter((p) => p.featured).map(pub)),
    forProject: (id: string) =>
      newest(d.publications.filter((x) => x.projectIds.includes(id)).map(pub)),
    forPerson: (id: string) =>
      newest(
        d.publications
          .filter(
            (p) =>
              p.authorIds.includes(id) ||
              d.events.some(
                (e) =>
                  p.eventIds.includes(e.id) &&
                  e.participants.some((x) => x.personId === id),
              ),
          )
          .map(pub),
      ),
  };
  const ProjectRepository = {
    all: () => d.projects.map(proj),
    featured: () => d.projects.filter((p) => p.featured).map(proj),
  };
  function chronicle(featuredOnly = false) {
    const posts = featuredOnly
      ? PublicationRepository.featured()
      : PublicationRepository.all();
    const projects = featuredOnly
      ? ProjectRepository.featured()
      : ProjectRepository.all();
    const launches = projects
      .filter((project) => project.date)
      .map((project) => ({
        ...project,
        badge: ui(l, 'project') + ' · ' + project.badge,
        facets: { ...project.facets, project: [project.id], kind: ['project'] },
      }));
    return newest([...posts, ...launches]);
  }
  const EventRepository = { all: () => newest(d.events.map(evt)) };
  const ParticipantRepository = {
    all: () => d.people.map(person),
    homeSupport: () =>
      d.people
        .filter(
          (p) =>
            !p.personaStatus ||
            (p.personaStatus === 'character' && p.showPersonaOnHome),
        )
        .map(person)
        .filter((card) => card.studioSupport || card.supportUrl),
  };
  const PlatformRepository = {
    all: () => d.platforms.map(platform),
    officialLinks: (): Record<string, string> =>
      Object.fromEntries(
        d.platforms
          .filter(
            (p) => p.owner.type === 'studio' && !p.demo && !p.closed && p.url,
          )
          .map((p) => [p.kind, p.url!]),
      ),
  };
  const DirectionRepository = { all: () => d.directions.map(direction) };
  function archive(): Card[] {
    const entries: Card[] = [];
    const add = (card: Card, type: string, suffix = card.id) => {
      if (!card.date || card.demo) return;
      entries.push({
        ...card,
        id: type + ':' + suffix,
        facets: {
          ...card.facets,
          year: [card.date.slice(0, 4)],
          archive_type: [type],
        },
      });
    };
    const names = (ids: string[]) =>
      d.people.filter((p) => ids.includes(p.id)).map((p) => person(p).title);
    for (const p of d.projects) {
      const card = proj(p);
      const authors = [...new Set([...p.authorIds, ...p.memberIds])];
      add(
        {
          ...card,
          badge: ui(l, 'archive_project'),
          searchText: [card.searchText, ...names(authors)]
            .filter(Boolean)
            .join(' '),
          facets: { ...card.facets, project: [p.id], author: authors },
        },
        'project',
      );
    }
    for (const p of d.people) {
      const card = person(p);
      for (const [i, h] of p.history.entries()) {
        add(
          {
            ...card,
            title: ui(l, h.type),
            summary: [
              card.title,
              ...dirs(h.directionIds).map((d) => d.title),
            ].join(' · '),
            lang: l,
            date: h.date,
            badge: ui(l, 'archive_membership'),
            direction: h.directionIds[0] ?? '',
            projectTitles: [],
            searchText: card.title,
            facets: { direction: h.directionIds, author: [p.id] },
          },
          'membership',
          p.id + ':' + i,
        );
      }
    }
    for (const e of d.events) {
      const card = evt(e);
      const authors = [...new Set(e.participants.map((p) => p.personId))];
      add(
        {
          ...card,
          searchText: [
            translated(e.translations, l, e.originalLocale).body?.join(' '),
            ...names(authors),
          ]
            .filter(Boolean)
            .join(' '),
          projectTitles: e.projectIds.map(
            (id) => proj(d.projects.find((p) => p.id === id)!).title,
          ),
          facets: { ...card.facets, author: authors },
        },
        'event',
      );
    }
    for (const p of d.publications) {
      const card = pub(p);
      const participants = d.events
        .filter((e) => p.eventIds.includes(e.id))
        .flatMap((e) => e.participants.map((p) => p.personId));
      const authors = [...new Set([...p.authorIds, ...participants])];
      add(
        {
          ...card,
          badge: ui(l, 'archive_publication') + ' · ' + card.badge,
          searchText: [
            translated(p.translations, l, p.originalLocale).body?.join(' '),
            ...names(authors),
          ]
            .filter(Boolean)
            .join(' '),
          facets: { ...card.facets, author: authors },
        },
        'publication',
      );
    }
    return newest(entries);
  }
  function list(section: Section): List {
    let items: Card[], fields: Facet[];
    switch (section) {
      case 'projects':
        items = ProjectRepository.all();
        fields = ['direction'];
        break;
      case 'network':
        items = ParticipantRepository.all();
        fields = ['direction', 'role'];
        break;
      case 'archives':
        items = archive();
        fields = ['archive_type', 'direction', 'project', 'author', 'year'];
        break;
      default:
        items = chronicle();
        fields = ['direction', 'project', 'author', 'kind', 'platform', 'tag'];
    }
    const options: List['options'] = {};
    function option(k: Facet, id: string) {
      switch (k) {
        case 'project':
          return proj(d.projects.find((x) => x.id === id)!).title;
        case 'author':
          return person(d.people.find((x) => x.id === id)!).title;
        case 'direction':
          return dirs([id])[0].title;
        case 'archive_type':
          return ui(
            l,
            ('archive_' + id) as
              | 'archive_project'
              | 'archive_membership'
              | 'archive_event'
              | 'archive_publication',
          );
        case 'role':
          return ui(l, id as ReturnType<typeof memberRole>);
        case 'kind':
          return id === 'project' ? ui(l, 'project') : term('kinds', id);
        case 'tag':
          return term('tags', id);
        case 'platform':
          return label(d.platforms.find((x) => x.id === id)!.name, l);
        default:
          return id;
      }
    }
    for (const field of fields) {
      const values = new Set(
        section === 'chronicle' && field === 'project'
          ? d.projects.map((project) => project.id)
          : items.flatMap((card) => card.facets[field] ?? []),
      );
      options[field] = [...values]
        .map((id) => ({ id, title: option(field, id) }))
        .sort((a, b) =>
          field === 'year'
            ? b.id.localeCompare(a.id)
            : a.title.localeCompare(b.title, l),
        );
    }
    return {
      section,
      items,
      options,
      platforms:
        section === 'network'
          ? d.platforms
              .filter((p) => p.owner.type === 'studio' && !p.demo)
              .map(platform)
          : [],
    };
  }
  const people = (
    ids: string[],
    role: 'author' | 'event_participant' | 'project_member' = 'author',
  ) =>
    d.people
      .filter((x) => ids.includes(x.id))
      .map((x) => ({ ...person(x), badge: ui(l, role) }));
  const projects = (ids: string[]) =>
    d.projects.filter((x) => ids.includes(x.id)).map(proj);
  function detail(section: Section, slug: string): Detail | undefined {
    const base = (item: Card): Detail => ({
      item,
      section,
      body: [],
      groups: [],
      notes: [],
      meta: [],
      platforms: [],
      links: [],
      media: [],
    });
    if (section === 'chronicle') {
      const p = d.publications.find((x) => x.slug === slug);
      if (!p) return;
      const v = base(pub(p));
      const events = d.events.filter((e) => p.eventIds.includes(e.id));
      v.groups = [
        { title: 'authors', items: people(p.authorIds) },
        {
          title: 'participants',
          items: people(
            events.flatMap((e) => e.participants.map((a) => a.personId)),
            'event_participant',
          ),
        },
        { title: 'projects', items: projects(p.projectIds) },
        { title: 'events', items: events.map(evt) },
        { title: 'directions', items: dirs(p.directionIds) },
      ];
      v.body = translated(p.translations, l, p.originalLocale).body ?? [];
      v.platforms = d.platforms
        .filter((x) => p.platformIds.includes(x.id))
        .map(platform);
      v.links = p.sources.map((a) => ({
        url: a.url,
        label: label(a.label, l),
      }));
      v.meta = [
        term('categories', p.categoryId),
        ...p.tags.map((id) => term('tags', id)),
      ];
      v.media = d.media
        .filter((m) => p.mediaIds.includes(m.id))
        .map((m) => ({
          embed: m.kind === 'embed',
          alt: label(m.alt, l),
          src:
            m.kind === 'embed'
              ? (m.provider === 'youtube'
                  ? 'https://www.youtube-nocookie.com/embed/'
                  : 'https://player.vimeo.com/video/') + m.videoId
              : m.kind === 'local'
                ? asset(m.src)
                : m.src,
        }));
      return v;
    }
    if (section === 'projects') {
      const p = d.projects.find((x) => x.slug === slug);
      if (!p) return;
      const v = base(proj(p));
      v.body = translated(p.translations, l, p.originalLocale).body ?? [];
      v.groups = [
        { title: 'related', items: PublicationRepository.forProject(p.id) },
        {
          title: 'events',
          items: newest(
            d.events.filter((e) => e.projectIds.includes(p.id)).map(evt),
          ),
        },
        { title: 'authors', items: people(p.authorIds) },
        { title: 'team', items: people(p.memberIds, 'project_member') },
        { title: 'directions', items: dirs(p.directionIds) },
        {
          title: 'goals',
          items: goals(l)
            .filter((g) => g.owner.type === 'project' && g.owner.id === p.id)
            .map((g) => g.item),
        },
      ];
      v.notes = p.notes.map((h) => ({ date: h.date, text: label(h.text, l) }));
      v.links = p.links.map((a) => ({ url: a.url, label: label(a.label, l) }));
      v.platforms = d.platforms
        .filter(
          (x) =>
            p.platformIds.includes(x.id) ||
            (x.owner.type === 'project' && x.owner.id === p.id),
        )
        .map(platform);
      return v;
    }
    if (section === 'network') {
      const p = d.people.find((x) => x.slug === slug);
      if (!p) return;
      const v = base(person(p));
      v.body = translated(p.translations, l, p.originalLocale).body ?? [];
      v.groups = [
        {
          title: 'related',
          items: PublicationRepository.forPerson(p.id).map((card) => {
            const publication = d.publications.find((x) => x.id === card.id)!;
            const relatedEvent = d.events.some(
              (e) =>
                publication.eventIds.includes(e.id) &&
                e.participants.some((a) => a.personId === p.id),
            );
            return {
              ...card,
              relation: [
                ...(publication.authorIds.includes(p.id)
                  ? [ui(l, 'publication_author')]
                  : []),
                ...(relatedEvent ? [ui(l, 'event_participant')] : []),
              ],
            };
          }),
        },
        {
          title: 'events',
          items: d.events
            .filter((e) => e.participants.some((x) => x.personId === p.id))
            .map(evt),
        },
        {
          title: 'projects',
          items: d.projects
            .filter(
              (x) => x.memberIds.includes(p.id) || x.authorIds.includes(p.id),
            )
            .map((project) => ({
              ...proj(project),
              relation: projectRoles(project, p.id).map((role) => ui(l, role)),
            })),
        },
        { title: 'directions', items: dirs(p.directionIds) },
        {
          title: 'goals',
          items: goals(l)
            .filter((g) => g.owner.type === 'person' && g.owner.id === p.id)
            .map((g) => g.item),
        },
      ];
      v.notes = [...p.history]
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((h) => ({
          date: h.date,
          text: [
            ui(l, h.type),
            ...dirs(h.directionIds).map((x) => x.title),
          ].join(' · '),
        }));
      const credits = d.people.flatMap((other) => {
        const character = p.personaStatus ? p : other;
        const author = p.personaStatus ? other : p;
        const roles = character.publicCredits.filter(
          (c) => c.personId === author.id,
        );
        return roles.length
          ? [{ ...person(other), relation: roles.map((c) => ui(l, c.role)) }]
          : [];
      });
      v.groups.unshift({
        title: p.personaStatus ? 'stage_team' : 'masquerade',
        items: credits,
      });
      v.links = p.links.map((a) => ({ url: a.url, label: label(a.label, l) }));
      v.platforms = d.platforms
        .filter((x) => x.owner.type === 'person' && x.owner.id === p.id)
        .map(platform);
      return v;
    }
    if (section === 'archives') {
      const e = d.events.find((x) => x.slug === slug);
      if (!e) return;
      const v = base(evt(e));
      v.body = translated(e.translations, l, e.originalLocale).body ?? [];
      v.groups = [
        {
          title: 'participants',
          items: e.participants.map((a) => ({
            ...person(d.people.find((p) => p.id === a.personId)!),
            badge: label(a.role, l),
          })),
        },
        {
          title: 'related',
          items: d.publications
            .filter((p) => p.eventIds.includes(e.id))
            .map(pub),
        },
        { title: 'projects', items: projects(e.projectIds) },
        { title: 'directions', items: dirs(e.directionIds) },
      ];
      return v;
    }
    if (section === 'directions') {
      const p = d.directions.find((x) => x.id === slug);
      if (!p) return;
      const v = base(direction(p));
      v.groups = [
        {
          title: 'projects',
          items: d.projects
            .filter((x) => x.directionIds.includes(p.id))
            .map(proj),
        },
        {
          title: 'related',
          items: d.publications
            .filter((x) => x.directionIds.includes(p.id))
            .map(pub),
        },
        {
          title: 'people',
          items: d.people
            .filter((x) => x.directionIds.includes(p.id))
            .map(person),
        },
      ];
      return v;
    }
  }
  return {
    PublicationRepository,
    chronicle,
    ProjectRepository,
    EventRepository,
    ParticipantRepository,
    PlatformRepository,
    DirectionRepository,
    list,
    detail,
    heroAlt: label(d.media.find((m) => m.id === 'citadel')!.alt, l),
  };
}
