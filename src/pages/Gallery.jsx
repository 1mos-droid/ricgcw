import React, { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Box, Button, Skeleton } from '@mui/material';
import { Images, Plus } from 'lucide-react';
import { collection, getDocs, addDoc, deleteDoc, doc, query, orderBy } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/page/PageHeader';
import Toolbar from '../components/page/Toolbar';
import EmptyState from '../components/page/EmptyState';
import Lightbox from '../components/content/Lightbox';
import GalleryUploadDialog from '../components/content/GalleryUploadDialog';
import '../components/content/content.css';

const MANAGER_ROLES = ['admin', 'branch_admin', 'developer'];
const SKELETON_HEIGHTS = [220, 160, 280, 190, 240, 170, 260, 200];

const Gallery = () => {
  const { showNotification, showConfirmation } = useWorkspace();
  const { hasRole } = useAuth();
  const canManage = hasRole?.(MANAGER_ROLES) ?? false;

  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [viewIndex, setViewIndex] = useState(null);
  const [newImageTitle, setNewImageTitle] = useState('');
  const [newImageFile, setNewImageFile] = useState(null);
  const deferredSearch = useDeferredValue(searchTerm);

  const fetchImages = useCallback(async () => {
    try {
      setLoading(true);
      const snapshot = await getDocs(query(collection(db, 'gallery'), orderBy('createdAt', 'desc')));
      setImages(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch {
      showNotification('Failed to fetch gallery.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showNotification]);

  useEffect(() => {
    document.title = 'Gallery | RICGCW';
  }, []);

  useEffect(() => {
    fetchImages();
  }, [fetchImages]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showNotification('Please select an image file.', 'warning');
      return;
    }
    setNewImageFile(file);
    if (!newImageTitle) setNewImageTitle(file.name.replace(/\.[^/.]+$/, ''));
  };

  const handleCloseUpload = () => {
    setUploadOpen(false);
    setNewImageTitle('');
    setNewImageFile(null);
  };

  const handleUpload = async () => {
    if (!newImageFile || !newImageTitle) {
      showNotification('Title and image are required.', 'warning');
      return;
    }
    setUploading(true);
    try {
      const fileRef = ref(storage, `gallery/${Date.now()}_${newImageFile.name}`);
      const uploadResult = await uploadBytes(fileRef, newImageFile);
      const imageUrl = await getDownloadURL(uploadResult.ref);
      const imageData = {
        title: newImageTitle,
        url: imageUrl,
        fileName: newImageFile.name,
        createdAt: new Date().toISOString(),
      };
      const docRef = await addDoc(collection(db, 'gallery'), imageData);
      setImages((prev) => [{ id: docRef.id, ...imageData }, ...prev]);
      showNotification('Image uploaded successfully!', 'success');
      handleCloseUpload();
    } catch (err) {
      console.error('Upload Error:', err);
      showNotification('Failed to upload image. Please try again.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = (image) => {
    showConfirmation({
      title: 'Delete photo',
      message: `Permanently remove "${image.title}" from the gallery?`,
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'gallery', image.id));
          setImages((prev) => prev.filter((img) => img.id !== image.id));
          setViewIndex(null);
          showNotification('Image removed from gallery.');
        } catch {
          showNotification('Failed to delete.', 'error');
        }
      },
    });
  };

  const filteredImages = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return q ? images.filter((img) => (img.title || '').toLowerCase().includes(q)) : images;
  }, [images, deferredSearch]);

  const uploadButton = canManage && (
    <Button variant="contained" startIcon={<Plus size={18} strokeWidth={1.75} />} onClick={() => setUploadOpen(true)}>
      Add photo
    </Button>
  );

  return (
    <Box>
      <PageHeader
        title="Gallery"
        description="Moments from our church family."
        meta={!loading && images.length > 0 ? <span style={{ fontSize: 13, fontVariantNumeric: 'tabular-nums', color: 'var(--text-tertiary)' }}>{images.length} photos</span> : null}
        actions={uploadButton || null}
      />
      <Toolbar search={{ value: searchTerm, onChange: setSearchTerm, placeholder: 'Search photos' }} />

      {loading ? (
        <div className="ct-masonry" aria-busy="true">
          {SKELETON_HEIGHTS.map((h, i) => <Skeleton key={i} variant="rounded" height={h} className="ct-masonry-skel" />)}
        </div>
      ) : filteredImages.length === 0 ? (
        <EmptyState
          icon={Images}
          title={searchTerm ? 'No photos match' : 'No photos yet'}
          description={searchTerm ? 'Try a different title.' : 'Photos from services and events will appear here.'}
          action={searchTerm ? <Button variant="outlined" onClick={() => setSearchTerm('')}>Clear search</Button> : uploadButton || null}
        />
      ) : (
        <div className="ct-masonry">
          {filteredImages.map((img, idx) => (
            <figure key={img.id} style={{ margin: 0 }}>
              <button type="button" className="ct-tilebox" onClick={() => setViewIndex(idx)} aria-label={`View ${img.title}`}>
                <img src={img.url} alt={img.title} loading="lazy" decoding="async" crossOrigin="anonymous" />
                <figcaption>{img.title}</figcaption>
              </button>
            </figure>
          ))}
        </div>
      )}

      <GalleryUploadDialog
        open={uploadOpen}
        onClose={handleCloseUpload}
        title={newImageTitle}
        onTitleChange={setNewImageTitle}
        file={newImageFile}
        onFileChange={handleFileChange}
        uploading={uploading}
        onUpload={handleUpload}
      />

      <Lightbox
        images={filteredImages}
        index={viewIndex}
        onIndexChange={setViewIndex}
        onClose={() => setViewIndex(null)}
        onDelete={canManage ? handleDelete : undefined}
      />
    </Box>
  );
};

export default Gallery;
