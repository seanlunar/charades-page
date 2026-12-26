UPDATE download_counts
SET downloads = 42
WHERE variant = 'standard';

UPDATE download_counts
SET downloads = 24
WHERE variant = 'older_phones';
