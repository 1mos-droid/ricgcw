import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Box, Button, Skeleton, Tab, Tabs } from '@mui/material';
import { BookOpen, FileText, Plus } from 'lucide-react';
import { collection, deleteDoc, doc, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';
import { safeParseDate } from '../utils/dateUtils';
import PageHeader from '../components/page/PageHeader';
import Toolbar from '../components/page/Toolbar';
import EmptyState from '../components/page/EmptyState';
import FilterPills from '../components/content/FilterPills';
import StudyCard from '../components/content/StudyCard';
import ResourceCard from '../components/content/ResourceCard';
import StudyDetailsDialog from '../components/StudyDetailsDialog';
import AddResourceDialog from '../components/AddResourceDialog';
import AddStudyDialog from '../components/AddStudyDialog';
import '../components/content/content.css';

const MANAGER_ROLES = ['admin', 'branch_admin', 'developer'];

const SCRIPTURES = [
  { text: 'Thy word is a lamp unto my feet, and a light unto my path.', ref: 'Psalm 119:105' },
  { text: 'This book of the law shall not depart out of thy mouth; but thou shalt meditate therein day and night.', ref: 'Joshua 1:8' },
  { text: 'And be not conformed to this world: but be ye transformed by the renewing of your mind.', ref: 'Romans 12:2' },
  { text: 'Man shall not live by bread alone, but by every word that proceedeth out of the mouth of God.', ref: 'Matthew 4:4' },
  { text: 'For the word of God is quick, and powerful, and sharper than any twoedged sword.', ref: 'Hebrews 4:12' },
  { text: 'Study to shew thyself approved unto God, a workman that needeth not to be ashamed, rightly dividing the word of truth.', ref: '2 Timothy 2:15' },
];

const byNewest = (a, b) => safeParseDate(b.createdAt || 0) - safeParseDate(a.createdAt || 0);
const matches = (query, ...fields) => !query || fields.some((field) => (field || '').toLowerCase().includes(query));

const BibleStudies = () => {
  const { showNotification, showConfirmation, filterData } = useWorkspace();
  const { hasRole } = useAuth();
  const canManage = hasRole?.(MANAGER_ROLES) ?? false;

  const [tab, setTab] = useState('studies');
  const [studySeries, setStudySeries] = useState([]);
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedStudy, setSelectedStudy] = useState(null);
  const [isAddResourceOpen, setIsAddResourceOpen] = useState(false);
  const [isAddStudyOpen, setIsAddStudyOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [studyFilter, setStudyFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const deferredSearch = useDeferredValue(searchTerm);

  const scripture = useMemo(() => SCRIPTURES[Math.floor(Math.random() * SCRIPTURES.length)], []);

  useEffect(() => {
    document.title = 'Bible studies | RICGCW';
  }, []);

  useEffect(() => {
    let cancelled = false;
    const fetchData = async () => {
      try {
        setLoading(true);
        const [seriesSnapshot, resourcesSnapshot] = await Promise.all([
          getDocs(collection(db, 'bible-studies')),
          getDocs(collection(db, 'resources')),
        ]);
        if (cancelled) return;
        setStudySeries(seriesSnapshot.docs.map((d) => ({ id: d.id, ...d.data() })).sort(byNewest));
        setResources(resourcesSnapshot.docs.map((d) => ({ id: d.id, ...d.data() })).sort(byNewest));
      } catch (err) {
        console.error('Bible Studies Sync Error:', err);
        if (!cancelled) showNotification('Failed to load content.', 'error');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchData();
    return () => { cancelled = true; };
  }, [showNotification]);

  const handleOpenResource = (res) => {
    if (!res.link) {
      showNotification('Resource link not available.', 'warning');
      return;
    }
    window.open(res.link, '_blank', 'noopener,noreferrer');
  };

  const onResourceAdded = (newResource) => {
    setResources((prev) => [newResource, ...prev]);
    showNotification('Resource added successfully!', 'success');
  };

  const onStudyAdded = (newStudy) => {
    setStudySeries((prev) => [newStudy, ...prev]);
    showNotification('Study module created!', 'success');
  };

  const handleDeleteStudy = (id, title) => {
    showConfirmation({
      title: 'Delete study',
      message: `Permanently delete "${title}"? This cannot be undone.`,
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'bible-studies', id));
          setStudySeries((prev) => prev.filter((s) => s.id !== id));
          showNotification('Module deleted.');
        } catch {
          showNotification('Deletion failed.', 'error');
        }
      },
    });
  };

  const handleDeleteResource = (id, title) => {
    showConfirmation({
      title: 'Delete resource',
      message: `Permanently delete "${title}"?`,
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'resources', id));
          setResources((prev) => prev.filter((r) => r.id !== id));
          showNotification('Resource removed.');
        } catch {
          showNotification('Deletion failed.', 'error');
        }
      },
    });
  };

  const scopedStudies = useMemo(() => filterData(studySeries), [studySeries, filterData]);
  const scopedResources = useMemo(() => filterData(resources), [resources, filterData]);
  const query = deferredSearch.trim().toLowerCase();

  const visibleStudies = useMemo(() => scopedStudies.filter((study) => {
    if (studyFilter === 'active' && !study.active) return false;
    if (studyFilter === 'paused' && study.active) return false;
    return matches(query, study.title, study.subtitle, study.department);
  }), [scopedStudies, studyFilter, query]);

  const visibleResources = useMemo(() => scopedResources.filter((res) => {
    if (typeFilter !== 'all' && (res.type || 'pdf') !== typeFilter) return false;
    return matches(query, res.title, res.department);
  }), [scopedResources, typeFilter, query]);

  const counts = useMemo(() => ({
    active: scopedStudies.filter((s) => s.active).length,
    pdf: scopedResources.filter((r) => (r.type || 'pdf') === 'pdf').length,
    audio: scopedResources.filter((r) => r.type === 'audio').length,
  }), [scopedStudies, scopedResources]);

  const isStudies = tab === 'studies';
  const hasQuery = Boolean(query) || (isStudies ? studyFilter !== 'all' : typeFilter !== 'all');
  const clearFilters = () => { setSearchTerm(''); setStudyFilter('all'); setTypeFilter('all'); };

  const addButton = canManage && (
    <Button
      variant="contained"
      startIcon={<Plus size={18} strokeWidth={1.75} />}
      onClick={() => (isStudies ? setIsAddStudyOpen(true) : setIsAddResourceOpen(true))}
    >
      {isStudies ? 'New study' : 'Add resource'}
    </Button>
  );

  const filters = isStudies ? (
    <FilterPills
      label="Study status"
      value={studyFilter}
      onChange={setStudyFilter}
      options={[
        { value: 'all', label: 'All', count: scopedStudies.length },
        { value: 'active', label: 'Active', count: counts.active },
        { value: 'paused', label: 'Paused', count: scopedStudies.length - counts.active },
      ]}
    />
  ) : (
    <FilterPills
      label="Resource type"
      value={typeFilter}
      onChange={setTypeFilter}
      options={[
        { value: 'all', label: 'All', count: scopedResources.length },
        { value: 'pdf', label: 'PDFs', count: counts.pdf },
        { value: 'audio', label: 'Audio', count: counts.audio },
      ]}
    />
  );

  const renderSkeletons = () => (
    <div className="ct-grid" aria-busy="true">
      {[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} variant="rounded" className="ct-skel" />)}
    </div>
  );

  const renderEmpty = (icon, title, description) => (
    <EmptyState
      icon={icon}
      title={hasQuery ? 'Nothing matches' : title}
      description={hasQuery ? 'Try a different search or clear the filters.' : description}
      action={hasQuery ? <Button variant="outlined" onClick={clearFilters}>Clear filters</Button> : addButton || null}
    />
  );

  return (
    <Box>
      <PageHeader
        title="Bible studies"
        description="Study series and teaching resources for every ministry."
        actions={addButton || null}
        tabs={(
          <Tabs value={tab} onChange={(_, next) => setTab(next)} aria-label="Library">
            <Tab value="studies" label={`Studies · ${scopedStudies.length}`} />
            <Tab value="resources" label={`Resources · ${scopedResources.length}`} />
          </Tabs>
        )}
      />

      <figure className="ct-verse" style={{ margin: '0 0 20px' }}>
        <q>{scripture.text}</q>
        <cite>{scripture.ref}</cite>
      </figure>

      <Toolbar
        search={{ value: searchTerm, onChange: setSearchTerm, placeholder: isStudies ? 'Search studies' : 'Search resources' }}
        filters={filters}
      />

      {loading ? renderSkeletons() : isStudies ? (
        visibleStudies.length === 0
          ? renderEmpty(BookOpen, 'No studies yet', 'Study series you create will appear here.')
          : (
            <div className="ct-grid">
              {visibleStudies.map((study) => (
                <StudyCard key={study.id} study={study} onOpen={setSelectedStudy} onDelete={canManage ? handleDeleteStudy : undefined} />
              ))}
            </div>
          )
      ) : (
        visibleResources.length === 0
          ? renderEmpty(FileText, 'No resources yet', 'Study guides and sermon audio will appear here.')
          : (
            <div className="ct-grid">
              {visibleResources.map((res) => (
                <ResourceCard key={res.id} resource={res} onOpen={handleOpenResource} onDelete={canManage ? handleDeleteResource : undefined} />
              ))}
            </div>
          )
      )}

      <StudyDetailsDialog open={selectedStudy !== null} onClose={() => setSelectedStudy(null)} study={selectedStudy} />
      <AddResourceDialog open={isAddResourceOpen} onClose={() => setIsAddResourceOpen(false)} onResourceAdded={onResourceAdded} />
      <AddStudyDialog open={isAddStudyOpen} onClose={() => setIsAddStudyOpen(false)} onStudyAdded={onStudyAdded} />
    </Box>
  );
};

export default BibleStudies;
