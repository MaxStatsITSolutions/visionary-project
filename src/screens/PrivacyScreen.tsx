import type { ReactNode } from 'react';
import { Box, Button, ButtonBase, Typography } from '@mui/material';
import { SheetHeader } from '../components/layout/SheetHeader';
import { Section } from '../components/layout/Section';
import { gridSx } from '../components/layout/grid';
import { colors, fonts } from '../theme/tokens';
import { reducedMotion } from '../motion/engine';
import type { Navigate } from '../types/navigation';

/** Marks a statement the site owner still has to confirm before launch. */
function ToConfirm({ children }: { children: ReactNode }) {
  return (
    <Box component="span" sx={{ display: 'inline', bgcolor: 'rgba(184, 121, 87, 0.14)', borderBottom: `1px dashed ${colors.copperDeep}`, px: 0.5 }}>
      <Box component="span" sx={{ fontFamily: fonts.mono, fontSize: '0.72em', letterSpacing: '0.08em', textTransform: 'uppercase', color: colors.copperDeep, mr: 0.75 }}>
        To confirm
      </Box>
      {children}
    </Box>
  );
}

const code = { fontFamily: fonts.mono, fontSize: '0.86em', bgcolor: 'rgba(25,27,26,0.06)', px: 0.5 } as const;
const C = ({ children }: { children: ReactNode }) => (
  <Box component="code" sx={code}>
    {children}
  </Box>
);

type Clause = { id: string; title: string; body: ReactNode };

const CLAUSES: Clause[] = [
  {
    id: 'who',
    title: 'Who runs VISIONARY',
    body: (
      <p>
        VISIONARY is a student internship project built in 2026. It is a working prototype, not a commercial service. <ToConfirm>The name and contact
        address of the person or organisation responsible for the data (the controller) have not been published yet.</ToConfirm>
      </p>
    ),
  },
  {
    id: 'account',
    title: 'Account information',
    body: (
      <>
        <p>
          You sign in with your email address. When you request a sign-in link, the address is sent to Supabase Auth, which emails you a one-time link. There
          is no password.
        </p>
        <p>
          Your account record holds your email address, an account ID and the times the account was created and last signed in. The Account screen shows you
          these values.
        </p>
      </>
    ),
  },
  {
    id: 'projects',
    title: 'Project data',
    body: (
      <p>
        When you save a project in the Studio we store its name, room type, interior direction, optional budget range and notes, the location of its photo
        (if any) and when it was created and last changed. Each project is tied to your account ID. Row Level Security rules in the database allow only your
        account to read, change or delete it.
      </p>
    ),
  },
  {
    id: 'photos',
    title: 'Room photos',
    body: (
      <>
        <p>
          A photo is optional. It is uploaded only when you save the project and have ticked the box confirming the upload. It is stored in a private storage
          bucket, in a folder named after your account ID, and only your account can open it. Accepted files are JPEG, PNG or WebP up to 10 MB.
        </p>
        <p>
          Photos are never public. When you view a project, the app asks for a link to the photo that stops working after 10 minutes. Photos are not used for
          anything else: they are not shared, analysed or sent to an AI service.
        </p>
      </>
    ),
  },
  {
    id: 'supabase',
    title: 'Where the data is kept',
    body: (
      <p>
        Accounts, projects and photos are kept with Supabase (authentication, a Postgres database and file storage), which the site uses as its back end. The
        app itself has no other server. <ToConfirm>The Supabase project’s hosting region, and the hosting provider that serves this website, have not been
        published yet.</ToConfirm>
      </p>
    ),
  },
  {
    id: 'device',
    title: 'What is stored in your browser',
    body: (
      <>
        <p>The app stores a few things on your device. They stay there until you remove them or the app clears them:</p>
        <Box component="ul" sx={{ pl: 2.5, '& li': { mb: 1 } }}>
          <li>
            <C>sb-…-auth-token</C> (local storage): your Supabase session, so you stay signed in. Signing out removes it.
          </li>
          <li>
            <C>visionary:studio-draft-v2</C> (local storage): your unsaved Studio answers. Cleared when the project is saved or you choose Start over.
          </li>
          <li>
            <C>visionary</C> database, <C>studio-photo</C> (IndexedDB): the photo you chose in the Studio, kept only while that draft is open. Cleared when you
            save, remove the photo or start over.
          </li>
          <li>
            <C>visionary:auth-return</C> (local storage): which screen to reopen after you sign in. Used once, ignored after an hour.
          </li>
          <li>
            <C>vz-motion</C> (local storage) and <C>vz-motion-notice</C> (session storage): your animation preference, and whether its notice was shown.
          </li>
        </Box>
        <p>The app sets no advertising or analytics cookies and includes no tracking scripts.</p>
      </>
    ),
  },
  {
    id: 'fonts',
    title: 'Fonts',
    body: (
      <p>
        The typefaces (Archivo and IBM Plex Mono) are loaded from Google Fonts. Like any web request, this tells Google your IP address and browser details.
        <ToConfirm>Whether to serve the fonts from this site instead, so that no request goes to Google.</ToConfirm>
      </p>
    ),
  },
  {
    id: 'demo',
    title: 'Demonstration concepts',
    body: (
      <p>
        The interior images in Explore, How it works and on the home page are pre-made demonstration concepts of one sample room, and the drawn studies are
        generated in your browser from each direction’s palette. None of them is made from your photo. VISIONARY does not generate images today.
      </p>
    ),
  },
  {
    id: 'ai',
    title: 'Future AI image generation',
    body: (
      <p>
        Generating concepts from your own photo is planned only as a possible later stage. It would be added only with the mentor’s approval, through a secure
        server-side connection, and this page would explain which service receives your photo before any photo is sent.
      </p>
    ),
  },
  {
    id: 'delete',
    title: 'Deleting your data',
    body: (
      <>
        <p>
          Open a project and choose Delete: its photo is removed from storage first, then the project itself. If the photo cannot be removed, the project is
          kept and you are told, so nothing is left half-deleted without you knowing.
        </p>
        <p>
          Signing out ends your session in this browser. <ToConfirm>Deleting the whole account, and how long data is kept after an account stops being used,
          are not available or defined yet; requests would go to the contact address above once it is published.</ToConfirm>
        </p>
      </>
    ),
  },
];

const OPEN_ITEMS = [
  'Name and contact address of the data controller',
  'Supabase project region and website hosting provider',
  'Account deletion process and retention period',
  'Whether to self-host the fonts',
  'Legal review of this page before a public launch',
];

export function PrivacyScreen({ onNavigate }: { onNavigate: Navigate }) {
  const jump = (id: string) => {
    const target = document.getElementById(`privacy-${id}`);
    if (!target) return;
    target.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    target.focus({ preventScroll: true });
  };

  return (
    <>
      <SheetHeader
        sheet="L-001"
        label="Privacy"
        note="Draft · updated 10 Dec 2026"
        title={['Privacy']}
        lede="What VISIONARY stores about you, where it is kept, who can see it and how to remove it. Written for this prototype as it works today."
      />
      <Section sx={{ py: { xs: 5, md: 9 } }}>
        <Box sx={{ ...gridSx, rowGap: 5, alignItems: 'start' }}>
          <Box component="nav" aria-label="Privacy sections" sx={{ gridColumn: { xs: '1 / -1', md: '1 / span 3' }, position: { md: 'sticky' }, top: { md: 100 } }}>
            <Typography variant="overline" component="p" color="text.secondary" sx={{ m: 0, pb: 1, borderBottom: `1px solid ${colors.ink}` }}>
              Contents
            </Typography>
            <Box component="ol" sx={{ listStyle: 'none', p: 0, m: 0, columns: { xs: 2, md: 1 }, columnGap: 2 }}>
              {CLAUSES.map((clause, i) => (
                <Box component="li" key={clause.id} sx={{ breakInside: 'avoid' }}>
                  <ButtonBase
                    onClick={() => jump(clause.id)}
                    sx={{ width: '100%', justifyContent: 'flex-start', gap: 1, py: 0.9, minHeight: 40, textAlign: 'left', borderBottom: `1px solid ${colors.line}`, '&:hover': { color: colors.copperDeep } }}
                  >
                    <Typography variant="overline" component="span" sx={{ color: colors.copperDeep, minWidth: 24 }}>
                      {String(i + 1).padStart(2, '0')}
                    </Typography>
                    <Typography variant="body2" component="span">
                      {clause.title}
                    </Typography>
                  </ButtonBase>
                </Box>
              ))}
            </Box>
          </Box>

          <Box sx={{ gridColumn: { xs: '1 / -1', md: '5 / span 7' }, minWidth: 0 }}>
            {CLAUSES.map((clause, i) => (
              <Box
                component="section"
                key={clause.id}
                id={`privacy-${clause.id}`}
                tabIndex={-1}
                aria-labelledby={`privacy-${clause.id}-title`}
                sx={{
                  outline: 'none',
                  scrollMarginTop: 100,
                  py: { xs: 3.5, md: 4.5 },
                  borderTop: `1px solid ${i === 0 ? colors.ink : colors.line}`,
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: '56px 1fr' },
                  gap: { xs: 1, sm: 2 },
                }}
              >
                <Typography variant="overline" component="span" aria-hidden sx={{ color: colors.copperDeep, pt: 0.5 }}>
                  §{String(i + 1).padStart(2, '0')}
                </Typography>
                <Box sx={{ '& p': { m: 0, mb: 1.75, color: colors.inkSoft, lineHeight: 1.7 }, '& p:last-child': { mb: 0 }, '& ul': { color: colors.inkSoft, m: 0, mb: 1.75 } }}>
                  <Typography id={`privacy-${clause.id}-title`} variant="h4" component="h2" sx={{ mb: 1.5 }}>
                    {clause.title}
                  </Typography>
                  {clause.body}
                </Box>
              </Box>
            ))}

            <Box component="aside" aria-labelledby="open-items-title" sx={{ mt: 4, p: { xs: 2.5, md: 3.5 }, border: `1px dashed ${colors.copperDeep}` }}>
              <Typography id="open-items-title" variant="overline" component="h2" sx={{ m: 0, color: colors.copperDeep }}>
                Open items for the site owner
              </Typography>
              <Box component="ul" sx={{ m: 0, mt: 1.5, pl: 2.5, color: colors.inkSoft, '& li': { mb: 0.75 } }}>
                {OPEN_ITEMS.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                Until these are settled, this page describes how the software behaves. It is not a legal guarantee.
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 5 }}>
              <Button variant="contained" onClick={() => onNavigate('studio')}>
                Start a project
              </Button>
              <Button variant="outlined" onClick={() => onNavigate('profile')}>
                Your account
              </Button>
            </Box>
          </Box>
        </Box>
      </Section>
    </>
  );
}
