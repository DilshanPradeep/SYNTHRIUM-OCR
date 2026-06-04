document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-input');
    const startCameraBtn = document.getElementById('start-camera-btn');
    
    const inputSection = document.getElementById('input-section');
    const cameraSection = document.getElementById('camera-section');
    const previewSection = document.getElementById('preview-section');
    const resultsSection = document.getElementById('results-section');
    const loadingOverlay = document.getElementById('loading-overlay');
    
    const video = document.getElementById('video');
    const canvas = document.getElementById('canvas');
    const captureBtn = document.getElementById('capture-btn');
    const cancelCameraBtn = document.getElementById('cancel-camera-btn');
    
    const imagePreview = document.getElementById('image-preview');
    const processBtn = document.getElementById('process-btn');
    const resetBtn = document.getElementById('reset-btn');
    const newScanBtn = document.getElementById('new-scan-btn');
    const copyBtn = document.getElementById('copy-btn');
    const toast = document.getElementById('toast');

    let currentFile = null;
    let stream = null;
    let rawResultData = null;

    // --- File Upload Logic ---
    dropZone.addEventListener('click', () => fileInput.click());

    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        if (e.dataTransfer.files.length) {
            handleFile(e.dataTransfer.files[0]);
        }
    });

    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length) {
            handleFile(e.target.files[0]);
        }
    });

    function handleFile(file) {
        if (!file.type.match('image.*')) {
            alert('Please select an image file (JPG, PNG).');
            return;
        }
        currentFile = file;
        const reader = new FileReader();
        reader.onload = (e) => {
            imagePreview.src = e.target.result;
            showSection(previewSection);
        };
        reader.readAsDataURL(file);
    }

    // --- Camera Logic ---
    video.addEventListener('loadedmetadata', () => {
        const container = document.querySelector('.camera-container');
        if (container && video.videoWidth && video.videoHeight) {
            container.style.aspectRatio = `${video.videoWidth} / ${video.videoHeight}`;
        }
    });

    startCameraBtn.addEventListener('click', async () => {
        try {
            try {
                stream = await navigator.mediaDevices.getUserMedia({ 
                    video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } } 
                });
            } catch (constraintErr) {
                console.warn('Ideal constraints failed, trying fallback constraints:', constraintErr);
                stream = await navigator.mediaDevices.getUserMedia({ 
                    video: { facingMode: 'environment' } 
                });
            }
            video.srcObject = stream;
            showSection(cameraSection);
        } catch (err) {
            alert('Error accessing camera. Please ensure permissions are granted. Note: Camera access requires a secure HTTPS connection on mobile devices.');
            console.error(err);
        }
    });

    cancelCameraBtn.addEventListener('click', () => {
        stopCamera();
        showSection(inputSection);
    });

    captureBtn.addEventListener('click', () => {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext('2d').drawImage(video, 0, 0);
        
        canvas.toBlob((blob) => {
            currentFile = new File([blob], "camera_capture.jpg", { type: "image/jpeg" });
            imagePreview.src = URL.createObjectURL(blob);
            stopCamera();
            showSection(previewSection);
        }, 'image/jpeg', 0.9);
    });

    function stopCamera() {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            stream = null;
        }
    }

    // --- API & Processing Logic ---
    resetBtn.addEventListener('click', () => {
        currentFile = null;
        fileInput.value = '';
        showSection(inputSection);
    });

    newScanBtn.addEventListener('click', () => {
        currentFile = null;
        fileInput.value = '';
        showSection(inputSection);
    });

    processBtn.addEventListener('click', async () => {
        if (!currentFile) return;

        loadingOverlay.classList.remove('hidden');

        const formData = new FormData();
        formData.append('file', currentFile);

        try {
            // Depending on environment, use relative or absolute path. 
            // Vercel routes `/api/extract` via vercel.json
            const response = await fetch('/api/extract', {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                const errText = await response.text();
                throw new Error(errText || `Server error: ${response.status}`);
            }

            const result = await response.json();
            
            if (result.success && result.data) {
                rawResultData = result.data;
                populateResults(result.data);
                showSection(resultsSection);
            } else {
                throw new Error('Invalid response format');
            }
        } catch (error) {
            alert(`Error processing invoice: ${error.message}`);
            console.error(error);
        } finally {
            loadingOverlay.classList.add('hidden');
        }
    });

    function populateResults(data) {
        const fields = [
            'invoice_number', 'invoice_date', 'vendor_name', 
            'customer_name', 'currency', 'subtotal', 
            'tax_amount', 'total_amount'
        ];

        fields.forEach(field => {
            const el = document.getElementById(`res-${field}`);
            if (el) {
                el.textContent = data[field] || 'N/A';
            }
        });
    }

    // --- Utils ---
    const sectionMap = new Map([
        [inputSection, 'input'],
        [cameraSection, 'camera'],
        [previewSection, 'preview'],
        [resultsSection, 'results']
    ]);
    const elementMap = new Map([
        ['input', inputSection],
        ['camera', cameraSection],
        ['preview', previewSection],
        ['results', resultsSection]
    ]);

    // Initialize base history state
    history.replaceState({ section: 'input' }, "", '#input');

    function showSection(sectionToShow, pushHistory = true) {
        const header = document.querySelector('.header');
        if (header) {
            if (sectionToShow === cameraSection) {
                header.classList.add('hidden');
                document.body.style.overflow = 'hidden';
            } else {
                header.classList.remove('hidden');
                document.body.style.overflow = '';
            }
        }

        const sectionId = sectionMap.get(sectionToShow);
        if (pushHistory && sectionId) {
            history.pushState({ section: sectionId }, "", `#${sectionId}`);
        }

        [inputSection, cameraSection, previewSection, resultsSection].forEach(sec => {
            if (sec === sectionToShow) {
                sec.classList.remove('hidden');
                sec.classList.add('fade-in');
            } else {
                sec.classList.add('hidden');
                sec.classList.remove('fade-in');
            }
        });
    }

    // Handle back button clicks or navigation states
    window.addEventListener('popstate', (event) => {
        const state = event.state;
        if (state && state.section) {
            const targetSection = elementMap.get(state.section);
            if (targetSection) {
                if (state.section !== 'camera') {
                    stopCamera();
                }
                showSection(targetSection, false);
            }
        } else {
            stopCamera();
            showSection(inputSection, false);
        }
    });

    copyBtn.addEventListener('click', () => {
        if (rawResultData) {
            navigator.clipboard.writeText(JSON.stringify(rawResultData, null, 2))
                .then(() => showToast())
                .catch(err => console.error('Failed to copy: ', err));
        }
    });

    function showToast() {
        toast.classList.remove('hidden');
        toast.classList.add('show');
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.classList.add('hidden'), 300);
        }, 2000);
    }
});
