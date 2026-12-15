import bindAll from 'lodash.bindall';
import PropTypes from 'prop-types';
import React from 'react';
import {connect} from 'react-redux';
import {projectTitleInitialState, setProjectTitle} from '../reducers/project-title';
import {setProjectUnchanged} from '../reducers/project-changed';
import {showStandardAlertWithMessage} from '../reducers/alerts';
import downloadBlob from '../lib/download-blob';
import {attachBrickwrightState} from '../lib/bw-project-bundle';
import {writeArtworkToZip} from '../lib/bw-artwork-bundle';
import {packActiveLms} from '../lib/mindstorms-lms';
import {captureNativeSave, saveNativeProject} from '../lib/tauri-bridge';
import {runProjectOperation} from '../lib/bw-project-operation';
/**
 * Project saver component passes a downloadProject function to its child.
 * It expects this child to be a function with the signature
 *     function (downloadProject, props) {}
 * The component can then be used to attach project saving functionality
 * to any other component:
 *
 * <SB3Downloader>{(downloadProject, props) => (
 *     <MyCoolComponent
 *         onClick={downloadProject}
 *         {...props}
 *     />
 * )}</SB3Downloader>
 *
 * Called with no mode (or an event, as an onClick), it exports: a browser download, or in the
 * app the share picker / Save As of lib/download-blob.js. In the desktop app it can instead
 * save the project as a native document: `downloadProject('save')` writes back to the file
 * that was opened, `downloadProject('saveAs')` asks where (lib/tauri-bridge.js).
 */
class SB3Downloader extends React.Component {
    constructor (props) {
        super(props);
        bindAll(this, [
            'downloadProject'
        ]);
    }
    downloadProject (mode) {
        const {vm, projectFilename, format, projectChanged, saveProjectSb3} = this.props;
        const documentMode = (mode === 'save' || mode === 'saveAs') && format === 'sb3' ? mode : null;
        const capture = async guard => {
            if (guard?.isCurrent() === false) return null;
            const project = vm?.runtime?.getTargetForStage?.();
            const scratch = await saveProjectSb3();
            const content = await attachBrickwrightState(scratch, {
                project, mutateZip: zip => writeArtworkToZip(zip, vm)
            });
            return format === 'lms' ?
                packActiveLms(content, projectFilename.replace(/\.sb3$/i, ''), {unchanged: !projectChanged}) : content;
        };

        // Hold the VM queue only for the snapshot, not while the native
        // chooser is open. The guard keeps a delayed save tied to that snapshot.
        const save = async () => {
            if (documentMode) {
                const guard = captureNativeSave(vm);
                const content = await runProjectOperation(vm, () => capture(guard));
                if (!content || !guard.isCurrent()) return;
                const result = await saveNativeProject(projectFilename, content, documentMode, guard);
                if (result.saved && guard.isUnchanged()) {
                    this.props.onSaveFinished?.();
                    this.props.onDocumentSaved?.(result.name);
                }
                return;
            }
            const content = await capture();
            this.props.onSaveFinished?.();
            return downloadBlob(format === 'lms' ? projectFilename.replace(/\.sb3$/i, '.lms') : projectFilename, content);
        };
        return save()
            .catch(err => {
                const detail = (err && (err.message || err.name)) || String(err);
                // eslint-disable-next-line no-console
                console.error('[brickwright] project export failed', err);
                if (this.props.onExportError) {
                    this.props.onExportError(detail);
                }
            });
    }
    render () {
        const {
            children
        } = this.props;
        return children(
            this.props.className,
            this.downloadProject
        );
    }
}

const getProjectFilename = (curTitle, defaultTitle) => {
    let filenameTitle = curTitle;
    if (!filenameTitle || filenameTitle.length === 0) {
        filenameTitle = defaultTitle;
    }
    return `${filenameTitle.substring(0, 100)}.sb3`;
};

SB3Downloader.propTypes = {
    children: PropTypes.func,
    className: PropTypes.string,
    onDocumentSaved: PropTypes.func,
    onExportError: PropTypes.func,
    onSaveFinished: PropTypes.func,
    projectFilename: PropTypes.string,
    projectChanged: PropTypes.bool,
    format: PropTypes.oneOf(['sb3', 'lms']),
    saveProjectSb3: PropTypes.func,
    vm: PropTypes.object
};
SB3Downloader.defaultProps = {
    className: '', format: 'sb3'
};

const mapStateToProps = state => ({
    vm: state.scratchGui.vm,
    saveProjectSb3: state.scratchGui.vm.saveProjectSb3.bind(state.scratchGui.vm),
    projectChanged: state.scratchGui.projectChanged,
    projectFilename: getProjectFilename(state.scratchGui.projectTitle, projectTitleInitialState)
});

// The dispatch prop was previously omitted entirely. It is needed now so an
// export failure can reach the GUI rather than only the console.
const mapDispatchToProps = dispatch => ({
    onExportError: detail => dispatch(showStandardAlertWithMessage('exportError', detail)),
    // A native document save leaves the editor in step with the file it wrote.
    onDocumentSaved: name => {
        if (name) dispatch(setProjectTitle(name.replace(/\.sb3$/i, '').substring(0, 100)));
        dispatch(setProjectUnchanged());
    }
});

export default connect(
    mapStateToProps,
    mapDispatchToProps
)(SB3Downloader);
