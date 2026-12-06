import PropTypes from 'prop-types';
import React from 'react';
import bindAll from 'lodash.bindall';
import ScanningStepComponent, {PHASES} from '../components/connection-modal/auto-scanning-step.jsx';
import VM from 'scratch-vm';
import {peripheralEventMatches} from '../lib/peripheral-event.js';

class AutoScanningStep extends React.Component {
    constructor (props) {
        super(props);
        bindAll(this, [
            'handlePeripheralListUpdate',
            'handlePeripheralScanTimeout',
            'handleStartScan',
            'handleRefresh'
        ]);
        this._scanIntent = null;
        this.state = {
            phase: PHASES.prescan
        };
    }
    componentWillUnmount () {
        this._scanIntent = null;
        this.unbindPeripheralUpdates();
    }
    handlePeripheralScanTimeout (event) {
        if (!this._scanIntent || !peripheralEventMatches(this.props.extensionId, event)) return;
        this._scanIntent = null;
        this.unbindPeripheralUpdates();
        this.setState({phase: PHASES.notfound});
        this.props.onStopScan();
    }
    handlePeripheralListUpdate (newList, event) {
        if (!this._scanIntent || !peripheralEventMatches(this.props.extensionId, event)) return;
        // TODO: sort peripherals by signal strength? so they don't jump around
        const peripheralArray = Object.keys(newList).map(id =>
            newList[id]
        );
        if (peripheralArray.length > 0) {
            this._scanIntent = null;
            this.unbindPeripheralUpdates();
            this.props.onConnecting(peripheralArray[0].peripheralId);
        }
    }
    bindPeripheralUpdates () {
        this.props.vm.on(
            'PERIPHERAL_LIST_UPDATE', this.handlePeripheralListUpdate);
        this.props.vm.on(
            'PERIPHERAL_SCAN_TIMEOUT', this.handlePeripheralScanTimeout);
    }
    unbindPeripheralUpdates () {
        this.props.vm.removeListener(
            'PERIPHERAL_LIST_UPDATE', this.handlePeripheralListUpdate);
        this.props.vm.removeListener(
            'PERIPHERAL_SCAN_TIMEOUT', this.handlePeripheralScanTimeout);
    }
    handleRefresh () {
        this._scanIntent = null;
        this.unbindPeripheralUpdates();
        this.props.onStopScan();
        this.setState({phase: PHASES.prescan});
    }
    handleStartScan () {
        if (this._scanIntent) return;
        const intent = {};
        this._scanIntent = intent;
        this.setState({phase: PHASES.pressbutton}, () => {
            if (this._scanIntent !== intent) return;
            this.bindPeripheralUpdates();
            this.props.onStartScan();
        });
    }
    render () {
        return (
            <ScanningStepComponent
                connectionTipIconURL={this.props.connectionTipIconURL}
                phase={this.state.phase}
                title={this.props.extensionId}
                onRefresh={this.handleRefresh}
                onStartScan={this.handleStartScan}
                onUpdatePeripheral={this.props.onUpdatePeripheral}
            />
        );
    }
}

AutoScanningStep.propTypes = {
    connectionTipIconURL: PropTypes.string,
    extensionId: PropTypes.string.isRequired,
    onConnecting: PropTypes.func.isRequired,
    onStartScan: PropTypes.func.isRequired,
    onStopScan: PropTypes.func.isRequired,
    onUpdatePeripheral: PropTypes.func,
    vm: PropTypes.instanceOf(VM).isRequired
};

export default AutoScanningStep;
