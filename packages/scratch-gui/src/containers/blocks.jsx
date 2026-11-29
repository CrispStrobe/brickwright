import bindAll from 'lodash.bindall';
import debounce from 'lodash.debounce';
import defaultsDeep from 'lodash.defaultsdeep';
import makeToolboxXML from '../lib/make-toolbox-xml';
import PropTypes from 'prop-types';
import {Icon, Popup, toolStyles} from '../components/tw-pseudocode/sim-lab-toolbar.jsx';
import {registerEditorMenuActions} from '../lib/editor-menu-actions.js';
import React from 'react';
import VMScratchBlocks from '../lib/blocks';
import VM from 'scratch-vm';

import log from '../lib/log.js';
import Prompt from './prompt.jsx';
import BlocksComponent from '../components/blocks/blocks.jsx';
import ExtensionLibrary from './extension-library.jsx';
import extensionData from '../lib/libraries/extensions/index.jsx';
import CustomProcedures from './custom-procedures.jsx';
import errorBoundaryHOC from '../lib/error-boundary-hoc.jsx';
import {BLOCKS_DEFAULT_SCALE, STAGE_DISPLAY_SIZES} from '../lib/layout-constants';
import DropAreaHOC from '../lib/drop-area-hoc.jsx';
import DragConstants from '../lib/drag-constants';
import defineDynamicBlock from '../lib/define-dynamic-block';
import {defineStaticExtensionBlocks} from '../lib/extension-block-definitions.js';
import {DEFAULT_THEME, getColorsForTheme, themeMap} from '../lib/themes';
import {injectExtensionBlockTheme, injectExtensionCategoryTheme} from '../lib/themes/blockHelpers';

import {connect} from 'react-redux';
import {updateToolbox} from '../reducers/toolbox';
import {activateColorPicker} from '../reducers/color-picker';
import {closeExtensionLibrary, openSoundRecorder, openConnectionModal} from '../reducers/modals';
import {activateCustomProcedures, deactivateCustomProcedures} from '../reducers/custom-procedures';
import {setConnectionModalExtensionId} from '../reducers/connection-modal';
import {updateMetrics} from '../reducers/workspace-metrics';
import LazyScratchBlocks from '../lib/lazy-scratch-blocks';
import {activateUndoSurface, notifyUndoState, registerUndoSurface} from '../lib/global-undo.js';
import {blocklyConfirm} from '../lib/native-dialog.js';
import {installBlocksNativeInput} from '../lib/blocks-native-input.js';
import {runAsWorkspaceReload, vmBlockListenerFor} from '../lib/workspace-reload-events.js';

import {
    activateTab,
    COSTUMES_TAB_INDEX,
    SOUNDS_TAB_INDEX
} from '../reducers/editor-tab';

const addFunctionListener = (object, property, callback) => {
    const oldFn = object[property];
    object[property] = function (...args) {
        const result = oldFn.apply(this, args);
        callback.apply(this, result);
        return result;
    };
};

const AssetLibraryNotice = React.lazy(() => import('../components/asset-library/notice.jsx'));

const DroppableBlocks = DropAreaHOC([
    DragConstants.BACKPACK_CODE
])(BlocksComponent);

class Blocks extends React.Component {
    constructor (props) {
        super(props);
        this.ScratchBlocks = VMScratchBlocks(props.vm);
        bindAll(this, [
            'attachVM',
            'detachVM',
            'getToolboxXML',
            'handleCategorySelected',
            'handleConnectionModalStart',
            'handleDrop',
            'handleStatusButtonUpdate',
            'handleOpenSoundRecorder',
            'handlePromptStart',
            'handlePromptCallback',
            'handlePromptClose',
            'handleCustomProceduresClose',
            'onScriptGlowOn',
            'onScriptGlowOff',
            'onBlockGlowOn',
            'onBlockGlowOff',
            'handleMonitorsUpdate',
            'handleExtensionAdded',
            'handleBlocksInfoUpdate',
            'onTargetsUpdate',
            'onVisualReport',
            'onWorkspaceUpdate',
            'onWorkspaceMetricsChange',
            'setBlocks',
            'setLocale'
        ]);
        this.ScratchBlocks.prompt = this.handlePromptStart;
        // "Delete N blocks?" / "Delete this variable (N uses)?": Blockly's default calls
        // callback(window.confirm(...)), which in the desktop/iOS app is an always-truthy Promise.
        this.ScratchBlocks.confirm = blocklyConfirm;
        this.ScratchBlocks.statusButtonCallback = this.handleConnectionModalStart;
        this.ScratchBlocks.recordSoundCallback = this.handleOpenSoundRecorder;

        this.state = {
            prompt: null,
            toolsOpen: false
        };
        this.onTargetsUpdate = debounce(this.onTargetsUpdate, 100);
        this.toolboxUpdateQueue = [];
    }
    componentDidMount () {
        this.ScratchBlocks = VMScratchBlocks(this.props.vm);
        // A comment bubble positioned on a workspace with no metrics (the
        // Blocks tab hidden while a project loads) dereferences null inside
        // positionBubble_ and the error unmounts the GUI. Generated projects
        // now write comments minimized, but any user project with an open
        // comment still walks this path - so it must degrade to a skipped
        // reposition, not a crash. (2026-08-10, examples 05-08.)
        const BubbleProto = this.ScratchBlocks.Bubble && this.ScratchBlocks.Bubble.prototype;
        if (BubbleProto && BubbleProto.positionBubble_ && !BubbleProto.__bwGuarded) {
            const orig = BubbleProto.positionBubble_;
            BubbleProto.positionBubble_ = function (...args) {
                try { return orig.apply(this, args); } catch (e) {
                    console.warn('[brickwright] comment bubble position skipped (hidden workspace):', e && e.message);
                }
            };
            BubbleProto.__bwGuarded = true;
        }
        this.ScratchBlocks.prompt = this.handlePromptStart;
        // "Delete N blocks?" / "Delete this variable (N uses)?": Blockly's default calls
        // callback(window.confirm(...)), which in the desktop/iOS app is an always-truthy Promise.
        this.ScratchBlocks.confirm = blocklyConfirm;
        this.ScratchBlocks.statusButtonCallback = this.handleConnectionModalStart;
        this.ScratchBlocks.recordSoundCallback = this.handleOpenSoundRecorder;

        this.ScratchBlocks.FieldColourSlider.activateEyedropper_ = this.props.onActivateColorPicker;
        this.ScratchBlocks.Procedures.externalProcedureDefCallback = this.props.onActivateCustomProcedures;
        this.ScratchBlocks.ScratchMsgs.setLocale(this.props.locale);

        // If toolboxXML is null (initial state — deferred because scratch-blocks
        // wasn't loaded yet at store init), generate it now.
        const toolboxXML = this.props.toolboxXML || makeToolboxXML(true);
        if (!this.props.toolboxXML) {
            this.props.updateToolboxState(toolboxXML);
        }
        const workspaceConfig = defaultsDeep({},
            Blocks.defaultOptions,
            this.props.options,
            {rtl: this.props.isRtl, toolbox: toolboxXML, colours: getColorsForTheme(this.props.theme)}
        );
        this.workspace = this.ScratchBlocks.inject(this.blocks, workspaceConfig);
        this._removeNativeInput = installBlocksNativeInput(this.workspace, this.ScratchBlocks);
        this._undoStateListener = () => notifyUndoState();
        this.workspace.addChangeListener(this._undoStateListener);
        // Blockly's stacks hold events; one step is one event group. The History
        // list names a step by what its events did ("Add whenflagclicked").
        const blockGroups = stack => {
            const events = !this.props.artworkOnly && this.workspace && this.workspace[stack] || [];
            const groups = [];
            events.forEach((event, index) => {
                if (!index || !event.group || event.group !== events[index - 1].group) groups.push([]);
                groups[groups.length - 1].push(event);
            });
            return groups;
        };
        const blockType = event => {
            const xml = event.xml || event.oldXml;
            const type = (xml && xml.getAttribute && xml.getAttribute('type')) ||
                (this.workspace.getBlockById(event.blockId) || {}).type || '';
            return type.replace(/^[a-z0-9]+_/, '');
        };
        const VERBS = [['create', 'Add'], ['delete', 'Remove'], ['var_create', 'Add variable'],
            ['var_delete', 'Remove variable'], ['var_rename', 'Rename variable'], ['change', 'Change'],
            ['move', 'Move'], ['comment_create', 'Add comment'], ['comment_delete', 'Remove comment'],
            ['comment_change', 'Edit comment'], ['comment_move', 'Move comment']];
        const stepName = group => {
            const found = VERBS.find(([type]) => group.some(event => event.type === type));
            if (!found) return 'Edit';
            const event = group.find(item => item.type === found[0]);
            const name = event.blockId ? blockType(event) : event.varName || '';
            return name ? `${found[1]} ${name}` : found[1];
        };
        const blockSteps = stack => blockGroups(stack).length;
        this._unregisterUndo = registerUndoSurface('blocks', {
            label: 'Blocks',
            canUndo: () => blockSteps('undoStack_') > 0,
            canRedo: () => blockSteps('redoStack_') > 0,
            depth: () => ({undo: blockSteps('undoStack_'), redo: blockSteps('redoStack_')}),
            steps: () => ({past: blockGroups('undoStack_').map(stepName),
                future: blockGroups('redoStack_').map(stepName).reverse()}),
            undo: () => {
                if (!this.workspace) return false;
                this.workspace.undo(false);
                return true;
            },
            redo: () => {
                if (!this.workspace) return false;
                this.workspace.undo(true);
                return true;
            }
        });
        if (this.props.isVisible) activateUndoSurface('blocks');

        // Register buttons under new callback keys for creating variables,
        // lists, and procedures from extensions.

        const toolboxWorkspace = this.workspace.getFlyout().getWorkspace();

        const varListButtonCallback = type =>
            (() => this.ScratchBlocks.Variables.createVariable(this.workspace, null, type));
        const procButtonCallback = () => {
            this.ScratchBlocks.Procedures.createProcedureDefCallback_(this.workspace);
        };

        toolboxWorkspace.registerButtonCallback('MAKE_A_VARIABLE', varListButtonCallback(''));
        toolboxWorkspace.registerButtonCallback('MAKE_A_LIST', varListButtonCallback('list'));
        toolboxWorkspace.registerButtonCallback('MAKE_A_PROCEDURE', procButtonCallback);
        // Extension buttons with their own callback (Arcade's "show more") register on the runtime.
        const flyoutCallback = toolboxWorkspace.getButtonCallback;
        toolboxWorkspace.getButtonCallback = key =>
            flyoutCallback.call(toolboxWorkspace, key) || this.props.vm.runtime.bwButtonCallbacks?.[key];

        // Store the xml of the toolbox that is actually rendered.
        // This is used in componentDidUpdate instead of prevProps, because
        // the xml can change while e.g. on the costumes tab.
        this._renderedToolboxXML = this.props.toolboxXML;

        // we actually never want the workspace to enable "refresh toolbox" - this basically re-renders the
        // entire toolbox every time we reset the workspace.  We call updateToolbox as a part of
        // componentDidUpdate so the toolbox will still correctly be updated
        this.setToolboxRefreshEnabled = this.workspace.setToolboxRefreshEnabled.bind(this.workspace);
        this.workspace.setToolboxRefreshEnabled = () => {
            this.setToolboxRefreshEnabled(false);
        };

        // @todo change this when blockly supports UI events
        addFunctionListener(this.workspace, 'translate', this.onWorkspaceMetricsChange);
        addFunctionListener(this.workspace, 'zoom', this.onWorkspaceMetricsChange);

        // "Pause here" on a block's context menu, plus the marker that shows
        // which blocks carry one. Loaded lazily and gated on the project having
        // declared pins, so an ordinary Scratch project pays nothing and sees
        // nothing. See lib/bw-debug/block-menu.js.
        import(/* webpackChunkName: "bw-debug-menu" */ '../lib/bw-debug/block-menu.js')
            .then(({installBreakpointMenu}) => {
                if (!this.workspace) return;   // unmounted while loading
                this.breakpointMenu = installBreakpointMenu(
                    this.ScratchBlocks, this.props.vm, () => this.props.locale,
                    // A condition is validated by the RUNNER (it knows which
                    // variables exist), so the menu hands it over rather than
                    // parsing it here. Without a runner yet, it is stored raw
                    // and validated when one appears.
                    (blockId, source) => {
                        import(/* webpackChunkName: "bw-debug" */ '../lib/bw-debug/breakpoints.js')
                            .then(({setCondition}) => setCondition(blockId, source));
                    });
                // Blockly rebuilds a block's SVG on load, drag and undo, so the
                // marker class has to be re-applied rather than set once.
                this.workspace.addChangeListener(() => {
                    if (this.breakpointMenu) this.breakpointMenu.repaint(this.workspace);
                });
                this.breakpointMenu.repaint(this.workspace);
            })
            .catch(() => {
                // A debugger that fails to load must not take the editor with it.
            });

        // CAD shapes: Build / Show CAD code… / Live preview on model blocks
        // (lib/bw-cad-blocks-menu.js). CAD Editor builds only.
        if (process.env.BW_ENABLE_CAD) {
            import(/* webpackChunkName: "bw-cad-blocks-menu" */ '../lib/bw-cad-blocks-menu.js')
                .then(({installCadShapesMenu}) => {
                    if (!this.workspace) return;
                    this.cadShapesMenu = installCadShapesMenu(this.ScratchBlocks, this.props.vm, () => this.props.locale);
                })
                .catch(() => { /* a menu that fails to load must not take the editor with it */ });
        }

        this._unregisterDesktopBlocks = registerEditorMenuActions('blocks', () => {
            if (!this.props.isVisible || this.props.artworkOnly || !this.workspace) return null;
            return Object.fromEntries(this.blockToolCommands(this.props.onAddExtension, this.props.onReadCode)
                .filter(([name]) => name !== 'undo' && name !== 'redo')
                .map(([name, label, run]) => [name, {label, run, enabled: true, location: 'edit'}]));
        });
        this.attachVM();
        // Only update blocks/vm locale when visible to avoid sizing issues
        // If locale changes while not visible it will get handled in didUpdate
        if (this.props.isVisible) {
            this.setLocale();
        }
    }
    shouldComponentUpdate (nextProps, nextState) {
        return (
            this.props.artworkOnly !== nextProps.artworkOnly ||
            this.state.prompt !== nextState.prompt ||
            this.state.toolsOpen !== nextState.toolsOpen ||
            this.props.isVisible !== nextProps.isVisible ||
            this._renderedToolboxXML !== nextProps.toolboxXML ||
            this.props.extensionLibraryVisible !== nextProps.extensionLibraryVisible ||
            this.props.customProceduresVisible !== nextProps.customProceduresVisible ||
            this.props.locale !== nextProps.locale ||
            this.props.anyModalVisible !== nextProps.anyModalVisible ||
            this.props.stageSize !== nextProps.stageSize
        );
    }
    componentDidUpdate (prevProps) {
        if (this.props.artworkOnly !== prevProps.artworkOnly) this.workspace.setVisible(this.props.isVisible && !this.props.artworkOnly);
        // If any modals are open, call hideChaff to close z-indexed field editors
        if (this.props.anyModalVisible && !prevProps.anyModalVisible) {
            this.ScratchBlocks.hideChaff();
        }

        // Only rerender the toolbox when the blocks are visible and the xml is
        // different from the previously rendered toolbox xml.
        // Do not check against prevProps.toolboxXML because that may not have been rendered.
        if (this.props.isVisible && this.props.toolboxXML !== this._renderedToolboxXML) {
            this.requestToolboxUpdate();
        }

        if (this.props.isVisible === prevProps.isVisible) {
            if (this.props.stageSize !== prevProps.stageSize) {
                // force workspace to redraw for the new stage size
                window.dispatchEvent(new Event('resize'));
            }
            return;
        }
        // @todo hack to resize blockly manually in case resize happened while hidden
        // @todo hack to reload the workspace due to gui bug #413
        if (this.props.isVisible) { // Scripts tab
            activateUndoSurface('blocks');
            this.workspace.setVisible(!this.props.artworkOnly);
            if (prevProps.locale !== this.props.locale || this.props.locale !== this.props.vm.getLocale()) {
                // call setLocale if the locale has changed, or changed while the blocks were hidden.
                // vm.getLocale() will be out of sync if locale was changed while not visible
                this.setLocale();
            } else {
                this.props.vm.refreshWorkspace();
                this.requestToolboxUpdate();
            }

            window.dispatchEvent(new Event('resize'));
        } else {
            this.workspace.setVisible(false);
            if (this.state.toolsOpen) this.setState({toolsOpen: false});
        }
    }
    componentWillUnmount () {
        this._unregisterDesktopBlocks?.();
        this._removeNativeInput?.();
        this.detachVM();
        if (this.breakpointMenu) {
            this.breakpointMenu.uninstall();
            this.breakpointMenu = null;
        }
        if (this.cadShapesMenu) {
            this.cadShapesMenu.uninstall();
            this.cadShapesMenu = null;
        }
        if (this._undoStateListener) this.workspace.removeChangeListener(this._undoStateListener);
        if (this._unregisterUndo) this._unregisterUndo();
        this.workspace.dispose();
        clearTimeout(this.toolboxUpdateTimeout);

        // Clear the flyout blocks so that they can be recreated on mount.
        this.props.vm.clearFlyoutBlocks();
    }
    requestToolboxUpdate () {
        clearTimeout(this.toolboxUpdateTimeout);
        this.toolboxUpdateTimeout = setTimeout(() => {
            this.updateToolbox();
        }, 0);
    }
    setLocale () {
        this.ScratchBlocks.ScratchMsgs.setLocale(this.props.locale);
        this.props.vm.setLocale(this.props.locale, this.props.messages)
            .then(() => {
                this.workspace.getFlyout().setRecyclingEnabled(false);
                this.props.vm.refreshWorkspace();
                this.requestToolboxUpdate();
                this.withToolboxUpdates(() => {
                    this.workspace.getFlyout().setRecyclingEnabled(true);
                });
            });
    }

    updateToolbox () {
        this.toolboxUpdateTimeout = false;

        const categoryId = this.workspace.toolbox_.getSelectedCategoryId();
        const offset = this.workspace.toolbox_.getCategoryScrollOffset();
        this.workspace.updateToolbox(this.props.toolboxXML);
        this._renderedToolboxXML = this.props.toolboxXML;

        // In order to catch any changes that mutate the toolbox during "normal runtime"
        // (variable changes/etc), re-enable toolbox refresh.
        // Using the setter function will rerender the entire toolbox which we just rendered.
        this.workspace.toolboxRefreshEnabled_ = true;

        const currentCategoryPos = this.workspace.toolbox_.getCategoryPositionById(categoryId);
        const currentCategoryLen = this.workspace.toolbox_.getCategoryLengthById(categoryId);
        if (offset < currentCategoryLen) {
            this.workspace.toolbox_.setFlyoutScrollPos(currentCategoryPos + offset);
        } else {
            this.workspace.toolbox_.setFlyoutScrollPos(currentCategoryPos);
        }

        const queue = this.toolboxUpdateQueue;
        this.toolboxUpdateQueue = [];
        queue.forEach(fn => fn());
    }

    withToolboxUpdates (fn) {
        // if there is a queued toolbox update, we need to wait
        if (this.toolboxUpdateTimeout) {
            this.toolboxUpdateQueue.push(fn);
        } else {
            fn();
        }
    }

    attachVM () {
        this.workspace.addChangeListener(vmBlockListenerFor(this.props.vm));
        this.flyoutWorkspace = this.workspace
            .getFlyout()
            .getWorkspace();
        this.flyoutWorkspace.addChangeListener(this.props.vm.flyoutBlockListener);
        this.flyoutWorkspace.addChangeListener(this.props.vm.monitorBlockListener);
        this.props.vm.addListener('SCRIPT_GLOW_ON', this.onScriptGlowOn);
        this.props.vm.addListener('SCRIPT_GLOW_OFF', this.onScriptGlowOff);
        this.props.vm.addListener('BLOCK_GLOW_ON', this.onBlockGlowOn);
        this.props.vm.addListener('BLOCK_GLOW_OFF', this.onBlockGlowOff);
        this.props.vm.addListener('VISUAL_REPORT', this.onVisualReport);
        this.props.vm.addListener('workspaceUpdate', this.onWorkspaceUpdate);
        this.props.vm.addListener('targetsUpdate', this.onTargetsUpdate);
        this.props.vm.addListener('MONITORS_UPDATE', this.handleMonitorsUpdate);
        this.props.vm.addListener('EXTENSION_ADDED', this.handleExtensionAdded);
        this.props.vm.addListener('BLOCKSINFO_UPDATE', this.handleBlocksInfoUpdate);
        this.props.vm.addListener('PERIPHERAL_CONNECTED', this.handleStatusButtonUpdate);
        this.props.vm.addListener('PERIPHERAL_DISCONNECTED', this.handleStatusButtonUpdate);
    }
    detachVM () {
        this.props.vm.removeListener('SCRIPT_GLOW_ON', this.onScriptGlowOn);
        this.props.vm.removeListener('SCRIPT_GLOW_OFF', this.onScriptGlowOff);
        this.props.vm.removeListener('BLOCK_GLOW_ON', this.onBlockGlowOn);
        this.props.vm.removeListener('BLOCK_GLOW_OFF', this.onBlockGlowOff);
        this.props.vm.removeListener('VISUAL_REPORT', this.onVisualReport);
        this.props.vm.removeListener('workspaceUpdate', this.onWorkspaceUpdate);
        this.props.vm.removeListener('targetsUpdate', this.onTargetsUpdate);
        this.props.vm.removeListener('MONITORS_UPDATE', this.handleMonitorsUpdate);
        this.props.vm.removeListener('EXTENSION_ADDED', this.handleExtensionAdded);
        this.props.vm.removeListener('BLOCKSINFO_UPDATE', this.handleBlocksInfoUpdate);
        this.props.vm.removeListener('PERIPHERAL_CONNECTED', this.handleStatusButtonUpdate);
        this.props.vm.removeListener('PERIPHERAL_DISCONNECTED', this.handleStatusButtonUpdate);
    }

    updateToolboxBlockValue (id, value) {
        this.withToolboxUpdates(() => {
            const block = this.workspace
                .getFlyout()
                .getWorkspace()
                .getBlockById(id);
            if (block) {
                block.inputList[0].fieldRow[0].setValue(value);
            }
        });
    }

    onTargetsUpdate () {
        if (this.props.vm.editingTarget && this.workspace.getFlyout()) {
            ['glide', 'move', 'set'].forEach(prefix => {
                this.updateToolboxBlockValue(`${prefix}x`, Math.round(this.props.vm.editingTarget.x).toString());
                this.updateToolboxBlockValue(`${prefix}y`, Math.round(this.props.vm.editingTarget.y).toString());
            });
        }
    }
    onWorkspaceMetricsChange () {
        const target = this.props.vm.editingTarget;
        if (target && target.id) {
            // Dispatch updateMetrics later, since onWorkspaceMetricsChange may be (very indirectly)
            // called from a reducer, i.e. when you create a custom procedure.
            // TODO: Is this a vehement hack?
            setTimeout(() => {
                this.props.updateMetrics({
                    targetID: target.id,
                    scrollX: this.workspace.scrollX,
                    scrollY: this.workspace.scrollY,
                    scale: this.workspace.scale
                });
            }, 0);
        }
    }
    onScriptGlowOn (data) {
        // VM execution continues while the selected project/workspace changes.
        // Only a rendered block in this workspace has a visual highlight.
        const block = this.workspace?.getBlockById(data.id);
        if (block?.rendered) this.workspace.glowStack(data.id, true);
    }
    onScriptGlowOff (data) {
        // VM execution continues while the selected project/workspace changes.
        // Only a rendered block in this workspace has a visual highlight.
        const block = this.workspace?.getBlockById(data.id);
        if (block?.rendered) this.workspace.glowStack(data.id, false);
    }
    onBlockGlowOn (data) {
        // VM execution continues while the selected project/workspace changes.
        // Only a rendered block in this workspace has a visual highlight.
        const block = this.workspace?.getBlockById(data.id);
        if (block?.rendered) this.workspace.glowBlock(data.id, true);
    }
    onBlockGlowOff (data) {
        // VM execution continues while the selected project/workspace changes.
        // Only a rendered block in this workspace has a visual highlight.
        const block = this.workspace?.getBlockById(data.id);
        if (block?.rendered) this.workspace.glowBlock(data.id, false);
    }
    onVisualReport (data) {
        this.workspace.reportValue(data.id, data.value);
    }
    getToolboxXML () {
        // Use try/catch because this requires digging pretty deep into the VM
        // Code inside intentionally ignores several error situations (no stage, etc.)
        // Because they would get caught by this try/catch
        try {
            let {editingTarget: target, runtime} = this.props.vm;
            const stage = runtime.getTargetForStage();
            if (!target) target = stage; // If no editingTarget, use the stage
            // Blockly cannot change an existing categorized toolbox to flyout
            // mode. Keep its category structure while removing all blocks.
            if (target?.bwAssetLibrary) return '<xml xmlns="http://www.w3.org/1999/xhtml"><category name="Artwork library" id="bw-artwork-library"></category></xml>';

            const stageCostumes = stage.getCostumes();
            const targetCostumes = target.getCostumes();
            const targetSounds = target.getSounds();
            const dynamicBlocksXML = injectExtensionCategoryTheme(
                this.props.vm.runtime.getBlocksXML(target),
                this.props.theme
            );
            return makeToolboxXML(false, target.isStage, target.id, dynamicBlocksXML,
                targetCostumes[targetCostumes.length - 1].name,
                stageCostumes[stageCostumes.length - 1].name,
                targetSounds.length > 0 ? targetSounds[targetSounds.length - 1].name : '',
                getColorsForTheme(this.props.theme)
            );
        } catch {
            return null;
        }
    }
    onWorkspaceUpdate (data) {
        // When we change sprites, update the toolbox to have the new sprite's blocks
        const toolboxXML = this.getToolboxXML();
        if (toolboxXML) {
            this.props.updateToolboxState(toolboxXML);
        }

        if (this.props.vm.editingTarget && !this.props.workspaceMetrics.targets[this.props.vm.editingTarget.id]) {
            this.onWorkspaceMetricsChange();
        }

        // Queue reload events for other Blockly listeners, but keep the VM
        // from receiving its own clear/load echo after this listener returns.
        // Restore the listener even when XML parsing or error reporting throws.
        this.workspace.removeChangeListener(vmBlockListenerFor(this.props.vm));
        try {
            const dom = this.ScratchBlocks.Xml.textToDom(data.xml);
            try {
                runAsWorkspaceReload(this.ScratchBlocks.Events, () =>
                    this.ScratchBlocks.Xml.clearWorkspaceAndLoadFromXml(dom, this.workspace));
            } catch (error) {
                // Keep an incomplete workspace usable, as for an ordinary
                // reload, while preserving the original error for reporting.
                if (error.message) {
                    error.message = `Workspace Update Error: ${error.message}`;
                }
                log.error(error);
            }
        } finally {
            this.workspace.addChangeListener(vmBlockListenerFor(this.props.vm));
        }

        if (this.props.vm.editingTarget && this.props.workspaceMetrics.targets[this.props.vm.editingTarget.id]) {
            const {scrollX, scrollY, scale} = this.props.workspaceMetrics.targets[this.props.vm.editingTarget.id];
            this.workspace.scrollX = scrollX;
            this.workspace.scrollY = scrollY;
            this.workspace.scale = scale;
            this.workspace.resize();
        }

        // Clear the undo state of the workspace since this is a
        // fresh workspace and we don't want any changes made to another sprites
        // workspace to be 'undone' here.
        this.workspace.clearUndo();
    }
    handleMonitorsUpdate (monitors) {
        // Update the checkboxes of the relevant monitors.
        // TODO: What about monitors that have fields? See todo in scratch-vm blocks.js changeBlock:
        // https://github.com/LLK/scratch-vm/blob/2373f9483edaf705f11d62662f7bb2a57fbb5e28/src/engine/blocks.js#L569-L576
        const flyout = this.workspace.getFlyout();
        for (const monitor of monitors.values()) {
            const blockId = monitor.get('id');
            const isVisible = monitor.get('visible');
            flyout.setCheckboxState(blockId, isVisible);
            // We also need to update the isMonitored flag for this block on the VM, since it's used to determine
            // whether the checkbox is activated or not when the checkbox is re-displayed (e.g. local variables/blocks
            // when switching between sprites).
            const block = this.props.vm.runtime.monitorBlocks.getBlock(blockId);
            if (block) {
                block.isMonitored = isVisible;
            }
        }
    }
    handleExtensionAdded (categoryInfo) {
        const defineBlocks = blockInfoArray => {
            if (blockInfoArray && blockInfoArray.length > 0) {
                const staticBlocksJson = [];
                const dynamicBlocksInfo = [];
                blockInfoArray.forEach(blockInfo => {
                    if (blockInfo.info && blockInfo.info.isDynamic) {
                        dynamicBlocksInfo.push(blockInfo);
                    } else if (blockInfo.json) {
                        staticBlocksJson.push(injectExtensionBlockTheme(blockInfo.json, this.props.theme,
                            this.workspace?.options?.pathToMedia, blockInfo.info));
                    }
                    // otherwise it's a non-block entry such as '---'
                });

                defineStaticExtensionBlocks(this.ScratchBlocks, staticBlocksJson);
                dynamicBlocksInfo.forEach(blockInfo => {
                    // This is creating the block factory / constructor -- NOT a specific instance of the block.
                    // The factory should only know static info about the block: the category info and the opcode.
                    // Anything else will be picked up from the XML attached to the block instance.
                    const extendedOpcode = `${categoryInfo.id}_${blockInfo.info.opcode}`;
                    const blockDefinition =
                        defineDynamicBlock(this.ScratchBlocks, categoryInfo, blockInfo, extendedOpcode);
                    this.ScratchBlocks.Blocks[extendedOpcode] = blockDefinition;
                });
            }
        };

        // scratch-blocks implements a menu or custom field as a special kind of block ("shadow" block)
        // these actually define blocks and MUST run regardless of the UI state
        defineBlocks(
            Object.getOwnPropertyNames(categoryInfo.customFieldTypes)
                .map(fieldTypeName => categoryInfo.customFieldTypes[fieldTypeName].scratchBlocksDefinition));
        defineBlocks(categoryInfo.menus);
        defineBlocks(categoryInfo.blocks);

        // Update the toolbox with new blocks if possible
        const toolboxXML = this.getToolboxXML();
        if (toolboxXML) {
            this.props.updateToolboxState(toolboxXML);
        }
    }
    handleBlocksInfoUpdate (categoryInfo) {
        // Static factories are retained until their definition actually changes.
        this.handleExtensionAdded(categoryInfo);
    }
    handleCategorySelected (categoryId) {
        const extension = extensionData.find(ext => ext.extensionId === categoryId);
        if (extension && extension.launchPeripheralConnectionFlow) {
            this.handleConnectionModalStart(categoryId);
        }

        this.withToolboxUpdates(() => {
            this.workspace.toolbox_.setSelectedCategoryById(categoryId);
        });
    }
    setBlocks (blocks) {
        this.blocks = blocks;
    }
    handlePromptStart (message, defaultValue, callback, optTitle, optVarType) {
        const p = {prompt: {callback, message, defaultValue}};
        p.prompt.title = optTitle ? optTitle :
            this.ScratchBlocks.Msg.VARIABLE_MODAL_TITLE;
        p.prompt.varType = typeof optVarType === 'string' ?
            optVarType : this.ScratchBlocks.SCALAR_VARIABLE_TYPE;
        p.prompt.showVariableOptions = // This flag means that we should show variable/list options about scope
            optVarType !== this.ScratchBlocks.BROADCAST_MESSAGE_VARIABLE_TYPE &&
            p.prompt.title !== this.ScratchBlocks.Msg.RENAME_VARIABLE_MODAL_TITLE &&
            p.prompt.title !== this.ScratchBlocks.Msg.RENAME_LIST_MODAL_TITLE;
        p.prompt.showCloudOption = (optVarType === this.ScratchBlocks.SCALAR_VARIABLE_TYPE) && this.props.canUseCloud;
        this.setState(p);
    }
    handleConnectionModalStart (extensionId) {
        this.props.onOpenConnectionModal(extensionId);
    }
    handleStatusButtonUpdate () {
        this.ScratchBlocks.refreshStatusButtons(this.workspace);
    }
    handleOpenSoundRecorder () {
        this.props.onOpenSoundRecorder();
    }

    /*
     * Pass along information about proposed name and variable options (scope and isCloud)
     * and additional potentially conflicting variable names from the VM
     * to the variable validation prompt callback used in scratch-blocks.
     */
    handlePromptCallback (input, variableOptions) {
        this.state.prompt.callback(
            input,
            this.props.vm.runtime.getAllVarNamesOfType(this.state.prompt.varType),
            variableOptions);
        this.handlePromptClose();
    }
    handlePromptClose () {
        this.setState({prompt: null});
    }
    handleCustomProceduresClose (data) {
        this.props.onRequestCloseCustomProcedures(data);
        const ws = this.workspace;
        ws.refreshToolboxSelection_();
        ws.toolbox_.scrollToCategoryById('myBlocks');
    }
    handleDrop (dragInfo) {
        if (this.props.vm.editingTarget?.bwAssetLibrary) return;
        fetch(dragInfo.payload.bodyUrl)
            .then(response => response.json())
            .then(blocks => this.props.vm.shareBlocksToTarget(blocks, this.props.vm.editingTarget.id))
            .then(() => {
                this.props.vm.refreshWorkspace();
                this.updateToolbox(); // To show new variables/custom blocks
            });
    }
    blockToolCommands (onAddExtension, onReadCode) {
        const de = /^de/i.test(this.props.locale);
        return [
            ['undo', de ? 'Rückgängig' : 'Undo', () => this.workspace.undo(false), this.workspace?.undoStack_.length > 0],
            ['redo', de ? 'Wiederholen' : 'Redo', () => this.workspace.undo(true), this.workspace?.redoStack_.length > 0],
            ['clean-up', de ? 'Blöcke aufräumen' : 'Clean up blocks', () => this.workspace.cleanUp()],
            ['zoom-in', de ? 'Vergrößern' : 'Zoom in', () => this.workspace.zoomCenter(1)],
            ['zoom-out', de ? 'Verkleinern' : 'Zoom out', () => this.workspace.zoomCenter(-1)],
            ['view-home', de ? 'Ansicht zurücksetzen' : 'Reset view', () => {
                this.workspace.setScale(this.workspace.options.zoomOptions.startScale);
                this.workspace.scrollCenter();
            }],
            ...(onReadCode ? [['from-blocks', de ? 'Als Code lesen' : 'Read Blocks into Code', onReadCode]] : []),
            ...(onAddExtension ? [['add-extension', de ? 'Erweiterung hinzufügen' : 'Add extension', onAddExtension]] : [])
        ];
    }

    renderTools (onAddExtension, onReadCode) {
        const title = /^de/i.test(this.props.locale) ? 'Weitere Blockwerkzeuge' : 'More Blocks controls';
        const commands = this.blockToolCommands(onAddExtension, onReadCode);
        return (
            <div style={{position: 'absolute', top: 8, right: 10, zIndex: 2}}>
                <Popup id="blocks-actions" overflowMenu label={title} align="right" width={270}
                    open={this.props.isVisible && this.state.toolsOpen}
                    onToggle={() => this.setState(s => ({toolsOpen: !s.toolsOpen}))}
                    onClose={() => this.setState({toolsOpen: false})}
                    button={<button type="button" data-testid="bw-blocks-actions-trigger"
                        title={title} aria-label={title} style={toolStyles(false).button}><Icon name="more" /></button>}>
                    {commands.map(([icon, label, run, enabled = true]) => (
                        <button key={icon} type="button" data-overflow-action onClick={run} disabled={!enabled || !this.workspace}>
                            <Icon name={icon} />
                            <span>{label}</span>
                        </button>
                    ))}
                </Popup>
            </div>
        );
    }

    render () {
        /* eslint-disable no-unused-vars */
        const {
            artworkOnly,
            onEditArtwork,
            onAddExtension,
            onReadCode,
            anyModalVisible,
            canUseCloud,
            customProceduresVisible,
            extensionLibraryVisible,
            options,
            stageSize,
            vm,
            isRtl,
            isVisible,
            onActivateColorPicker,
            onOpenConnectionModal,
            onOpenSoundRecorder,
            updateToolboxState,
            onActivateCustomProcedures,
            onRequestCloseExtensionLibrary,
            onRequestCloseCustomProcedures,
            toolboxXML,
            updateMetrics: updateMetricsProp,
            workspaceMetrics,
            ...props
        } = this.props;
        /* eslint-enable no-unused-vars */
        return (
            <React.Fragment>
                {artworkOnly && <React.Suspense fallback={null}>
                    <AssetLibraryNotice locale={this.props.locale} onEditArtwork={onEditArtwork} />
                </React.Suspense>}
                <DroppableBlocks
                    style={artworkOnly ? {display: 'none'} : undefined}
                    componentRef={this.setBlocks}
                    onDrop={this.handleDrop}
                    {...props}
                />
                {isVisible && !artworkOnly && this.renderTools(onAddExtension, onReadCode)}
                {this.state.prompt ? (
                    <Prompt
                        defaultValue={this.state.prompt.defaultValue}
                        isStage={vm.runtime.getEditingTarget().isStage}
                        showListMessage={this.state.prompt.varType === this.ScratchBlocks.LIST_VARIABLE_TYPE}
                        label={this.state.prompt.message}
                        showCloudOption={this.state.prompt.showCloudOption}
                        showVariableOptions={this.state.prompt.showVariableOptions}
                        title={this.state.prompt.title}
                        vm={vm}
                        onCancel={this.handlePromptClose}
                        onOk={this.handlePromptCallback}
                    />
                ) : null}
                {extensionLibraryVisible ? (
                    <ExtensionLibrary
                        vm={vm}
                        onCategorySelected={this.handleCategorySelected}
                        onRequestClose={onRequestCloseExtensionLibrary}
                    />
                ) : null}
                {customProceduresVisible ? (
                    <CustomProcedures
                        options={{
                            media: options.media
                        }}
                        onRequestClose={this.handleCustomProceduresClose}
                    />
                ) : null}
            </React.Fragment>
        );
    }
}

Blocks.propTypes = {
    artworkOnly: PropTypes.bool,
    onAddExtension: PropTypes.func,
    onReadCode: PropTypes.func,
    onEditArtwork: PropTypes.func,
    anyModalVisible: PropTypes.bool,
    canUseCloud: PropTypes.bool,
    customProceduresVisible: PropTypes.bool,
    extensionLibraryVisible: PropTypes.bool,
    isRtl: PropTypes.bool,
    isVisible: PropTypes.bool,
    locale: PropTypes.string.isRequired,
    messages: PropTypes.objectOf(PropTypes.string),
    onActivateColorPicker: PropTypes.func,
    onActivateCustomProcedures: PropTypes.func,
    onOpenConnectionModal: PropTypes.func,
    onOpenSoundRecorder: PropTypes.func,
    onRequestCloseCustomProcedures: PropTypes.func,
    onRequestCloseExtensionLibrary: PropTypes.func,
    options: PropTypes.shape({
        media: PropTypes.string,
        zoom: PropTypes.shape({
            controls: PropTypes.bool,
            wheel: PropTypes.bool,
            startScale: PropTypes.number
        }),
        comments: PropTypes.bool,
        collapse: PropTypes.bool
    }),
    stageSize: PropTypes.oneOf(Object.keys(STAGE_DISPLAY_SIZES)).isRequired,
    theme: PropTypes.oneOf(Object.keys(themeMap)),
    toolboxXML: PropTypes.string,
    updateMetrics: PropTypes.func,
    updateToolboxState: PropTypes.func,
    vm: PropTypes.instanceOf(VM).isRequired,
    workspaceMetrics: PropTypes.shape({
        targets: PropTypes.objectOf(PropTypes.object)
    })
};

Blocks.defaultOptions = {
    zoom: {
        controls: true,
        wheel: true,
        startScale: BLOCKS_DEFAULT_SCALE
    },
    grid: {
        spacing: 40,
        length: 2,
        colour: '#ddd'
    },
    comments: true,
    collapse: false,
    sounds: false
};

Blocks.defaultProps = {
    isVisible: true,
    options: Blocks.defaultOptions,
    theme: DEFAULT_THEME
};

const mapStateToProps = state => ({
    artworkOnly: Boolean(state.scratchGui.vm.editingTarget?.bwAssetLibrary),
    anyModalVisible: (
        Object.keys(state.scratchGui.modals).some(key => state.scratchGui.modals[key]) ||
        state.scratchGui.mode.isFullScreen
    ),
    extensionLibraryVisible: state.scratchGui.modals.extensionLibrary,
    isRtl: state.locales.isRtl,
    locale: state.locales.locale,
    messages: state.locales.messages,
    toolboxXML: state.scratchGui.toolbox.toolboxXML,
    customProceduresVisible: state.scratchGui.customProcedures.active,
    workspaceMetrics: state.scratchGui.workspaceMetrics,
});

const mapDispatchToProps = dispatch => ({
    onEditArtwork: () => dispatch(activateTab(COSTUMES_TAB_INDEX)),
    onActivateColorPicker: callback => dispatch(activateColorPicker(callback)),
    onActivateCustomProcedures: (data, callback) => dispatch(activateCustomProcedures(data, callback)),
    onOpenConnectionModal: id => {
        dispatch(setConnectionModalExtensionId(id));
        dispatch(openConnectionModal());
    },
    onOpenSoundRecorder: () => {
        dispatch(activateTab(SOUNDS_TAB_INDEX));
        dispatch(openSoundRecorder());
    },
    onRequestCloseExtensionLibrary: () => {
        dispatch(closeExtensionLibrary());
    },
    onRequestCloseCustomProcedures: data => {
        dispatch(deactivateCustomProcedures(data));
    },
    updateToolboxState: toolboxXML => {
        dispatch(updateToolbox(toolboxXML));
    },
    updateMetrics: metrics => {
        dispatch(updateMetrics(metrics));
    }
});

import LoadScratchBlocksHOC from '../lib/load-scratch-blocks-hoc.jsx';

export default LoadScratchBlocksHOC(
    errorBoundaryHOC('Blocks')(
        connect(
            mapStateToProps,
            mapDispatchToProps
        )(Blocks)
    )
);
