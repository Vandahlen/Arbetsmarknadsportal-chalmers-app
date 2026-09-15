-- Sample rows for public.listings so the app has something to show
-- in the emulator. Program 'D' is included since App.tsx hardcodes
-- userProgram = 'D' for now.

insert into public.listings
  (type, "titleSv", "titleEn", "descriptionSv", "descriptionEn", company, programs, location, status, "applicationDeadline", term, "logoColor", "coverColor")
values
  ('thesis', 'Examensarbete: Autonoma system', 'Thesis: Autonomous Systems',
   'Vi söker studenter för ett examensarbete inom autonoma system och maskininlärning.',
   'We are looking for students for a thesis on autonomous systems and machine learning.',
   'Volvo Cars', array['D', 'E'], 'Göteborg', 'published', now() + interval '30 days', 'VT', '#00ACFF', '#003D66'),

  ('job', 'Junior Utvecklare', 'Junior Developer',
   'Vi letar efter en junior utvecklare till vårt team i Göteborg.',
   'We are looking for a junior developer to join our team in Gothenburg.',
   'Ericsson', array['D', 'IT'], 'Göteborg', 'published', now() + interval '14 days', 'HT', '#F86600', '#7A3300'),

  ('mentorship', 'Mentorskapsprogram 2026', 'Mentorship Program 2026',
   'Bli mentor eller adept i årets mentorskapsprogram för Chalmersstudenter.',
   'Become a mentor or mentee in this year''s mentorship program for Chalmers students.',
   'Chalmers Studentkår', array['D', 'M', 'V'], 'Göteborg', 'published', now() + interval '21 days', 'Båda', '#D8004D', '#4D001A');
