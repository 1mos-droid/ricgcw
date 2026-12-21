import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Collapse } from '@mui/material';
import { ChevronDown, FileText, Mail, SearchX, Shield, Trash2 } from 'lucide-react';
import PageHeader from '../components/page/PageHeader';
import Section from '../components/page/Section';
import Toolbar from '../components/page/Toolbar';
import EmptyState from '../components/page/EmptyState';
import FilterPills from '../components/content/FilterPills';
import { FAQS, HELP_TOPICS } from '../components/content/helpContent';
import '../components/content/content.css';

const ICON = { size: 16, strokeWidth: 1.75 };
const TOPIC_LABEL = Object.fromEntries(HELP_TOPICS.map((t) => [t.value, t.label]));

const highlight = (text, query) => {
  if (!query) return text;
  const index = text.toLowerCase().indexOf(query);
  if (index === -1) return text;
  return <>{text.slice(0, index)}<mark>{text.slice(index, index + query.length)}</mark>{text.slice(index + query.length)}</>;
};

const Help = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [topic, setTopic] = useState('all');
  const [expandedId, setExpandedId] = useState(null);
  const deferredSearch = useDeferredValue(searchTerm);

  useEffect(() => {
    document.title = 'Help | RICGCW';
  }, []);

  const query = deferredSearch.trim().toLowerCase();
  const results = useMemo(() => FAQS.filter((faq) => (
    (topic === 'all' || faq.topic === topic)
    && (!query || faq.q.toLowerCase().includes(query) || faq.a.toLowerCase().includes(query))
  )), [topic, query]);

  const topicOptions = useMemo(() => HELP_TOPICS.map((t) => ({
    ...t,
    count: t.value === 'all' ? FAQS.length : FAQS.filter((f) => f.topic === t.value).length,
  })), []);

  return (
    <Box>
      <PageHeader title="Help" description="Answers to common questions about using RICGCW." />

      <div className="ct-help">
        <div>
          <div className="ct-help-hero">
            <Toolbar
              search={{ value: searchTerm, onChange: setSearchTerm, placeholder: 'Search questions, e.g. visitors or password' }}
              filters={<FilterPills label="Topic" options={topicOptions} value={topic} onChange={setTopic} />}
            />
          </div>

          {results.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No answers match"
              description="Try another word, or email us and we’ll help."
              action={<Button variant="outlined" onClick={() => { setSearchTerm(''); setTopic('all'); }}>Clear search</Button>}
            />
          ) : (
            <div className="ct-faq">
              {results.map((faq) => {
                const open = expandedId === faq.id || Boolean(query);
                const panelId = `faq-${faq.id}`;
                return (
                  <div className="ct-faq-item" key={faq.id}>
                    <button
                      type="button"
                      className="ct-faq-q"
                      aria-expanded={open}
                      aria-controls={panelId}
                      onClick={() => setExpandedId(expandedId === faq.id ? null : faq.id)}
                    >
                      <span>{highlight(faq.q, query)}</span>
                      <ChevronDown size={18} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                    <Collapse in={open} timeout={180} unmountOnExit>
                      <div className="ct-faq-a" id={panelId}>
                        {topic === 'all' && <span className="ct-faq-tag">{TOPIC_LABEL[faq.topic]}</span>}
                        <div>{highlight(faq.a, query)}</div>
                      </div>
                    </Collapse>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <Box sx={{ display: 'grid', gap: 2 }}>
          <Section title="Still need help?" description="Email the church admin team and we’ll get back to you.">
            <Button
              fullWidth
              variant="contained"
              component="a"
              href="mailto:support@ricgcw.org"
              startIcon={<Mail size={18} strokeWidth={1.75} />}
            >
              Email support
            </Button>
          </Section>
          <Section title="Policies" padding="sm">
            <Box sx={{ display: 'grid' }}>
              <Button component={RouterLink} to="/privacy-policy" startIcon={<Shield {...ICON} />} sx={{ justifyContent: 'flex-start' }}>Privacy policy</Button>
              <Button component={RouterLink} to="/terms-of-service" startIcon={<FileText {...ICON} />} sx={{ justifyContent: 'flex-start' }}>Terms of service</Button>
              <Button component={RouterLink} to="/delete-account" startIcon={<Trash2 {...ICON} />} sx={{ justifyContent: 'flex-start' }}>Delete my account</Button>
            </Box>
          </Section>
        </Box>
      </div>
    </Box>
  );
};

export default Help;
